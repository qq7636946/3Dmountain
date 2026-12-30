/* 為何選擇我們的路（index3，2026-12-29）：標題＋四站，躺在俯瞰的海上。
   每一塊都釘在水面上的一點（plan.js 的座標），每一格問 sea.place() 那一點在螢幕哪裡，所以和下面的水一起走，不會滑。
   什麼時候出現：整塊完整站在畫面裡才進來，快要被切到以前就退；進退各走自己的時間（CSS），停在哪裡都不會只剩半截。
   每一格只寫 transform，不讀版面。 */
import { plan as makePlan, onward } from "./plan.js?v=mid-1";
const HERE = new URL("./photos/", import.meta.url).href;
export const TITLE = { en: ["WHY", "FINNOVATION"], lead: "為何選擇我們", body: ["恒灝以科技洞察市場，以紀律管理風險，", "聚焦量化研究、公開市場、成長型企業與金融工具，", "將資料與產業理解，化為穩健多元的投資布局"] };
export const STOPS = [
  { id: "research", t: "RESEARCH", s: "深度研究，理解價值", b: "從資料、產業與市場脈絡出發，讓每一個判斷都有清晰的依據", k: ["資料研究", "產業脈絡", "價值判斷"], pic: "responsibility-team", pos: "50% 50%" },
  { id: "technology", t: "TECHNOLOGY", s: "以科技，拓展洞察", b: "連結資料分析與金融專業，將複雜訊號轉化為可驗證的投資思考", k: ["資料分析", "模型驗證", "金融專業"], pic: "governance-architecture", pos: "10% 50%" },
  { id: "discipline", t: "DISCIPLINE", s: "以紀律，面對變化", b: "持續檢視風險、假設與條件，在變動的市場中維持決策的一致性", k: ["風險檢視", "條件驗證", "決策紀律"], pic: "strategy-growth", pos: "50% 50%" },
  { id: "partnership", t: "PARTNERSHIP", s: "以長期，陪伴成長", b: "讓知識、資本與企業彼此連結，從共同理解走向長期價值", k: ["知識連結", "資本支持", "長期成長"], pic: "strategy-derivatives", pos: "50% 50%" },
];
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const cut = s => s.split(/(?<=，)/).map(x => `<span class="w-l">${x}</span>`).join("");
const row = (tag, cls, html, i, more = "") => `<span class="w-row ${cls}-row"><${tag} class="${cls}" style="--i:${i}"${more}>${html}</${tag}></span>`;

/* ahead（2026-12-29）：一個 promise，等它好了，趁載入畫面還蓋著就量好、看不見地畫過一次；海備好以後再用 join() 接上來。
   以前等海載好才量、才畫，捲到大水滴落下前會停一下。idle：可以做事的時候才放行（開場的水面正在打開、手正在捲，就等一下） */
export async function createWay({ app = {}, sea = null, plan = makePlan, host = document.getElementById("story"), ahead = null, idle = null } = {}) {
  document.getElementById("way-css") || await new Promise(ok => { const l = document.createElement("link"); l.id = "way-css"; l.rel = "stylesheet"; l.href = new URL("./way.css?v=mid-1", import.meta.url).href; l.onload = l.onerror = ok; document.head.append(l); });
  const still = !!app.still, root = document.createElement("section"); root.id = "way"; root.setAttribute("aria-labelledby", "way-title");
  root.innerHTML = `<div class="w-at w-intro"><div class="w-words">${row("h2", "w-title", TITLE.en.map(x => `<span class="w-l">${x}</span>`).join(" "), 0, ` id="way-title" lang="en"`)}${row("p", "w-lead", TITLE.lead, 1)}${row("p", "w-body", TITLE.body.map(x => `<span class="w-l">${x.replace(/(?<=公開市場、)/, "<br class=\"w-br\">")}</span>`).join(""), 2)}${row("p", "w-path", STOPS.map(s => s.t).join(" → "), 3, ` lang="en" aria-hidden="true"`)}</div></div>`
    + STOPS.map((s, i) => `<article class="w-at w-stop" aria-labelledby="way-${s.id}"><div class="w-disc"><i class="w-wave"></i><i class="w-wave"></i><button type="button" class="w-photo" aria-label="前往 ${s.t}：${s.s}"><span><img alt="" decoding="async" draggable="false" style="object-position:${s.pos}"></span></button><i class="w-ring"></i></div><div class="w-side"><div class="w-words">${row("p", "w-num", `0${i + 1}.`, 0, ` aria-hidden="true"`)}${row("h3", "w-name", s.t, 1, ` id="way-${s.id}" lang="en"`)}${row("p", "w-tag", s.s, 2)}${row("p", "w-text", cut(s.b), 3)}${row("p", "w-keys", s.k.map(k => `<b>${k}</b>`).join(""), 4)}</div></div></article>`).join("");
  host && host.isConnected ? host.prepend(root) : document.body.append(root);

  const $$ = s => [...root.querySelectorAll(s)], blocks = [$$(".w-intro")[0], ...$$(".w-stop")].map((el, i) => ({ el, i, words: el.querySelector(".w-words"), disc: el.querySelector(".w-disc"), side: el.querySelector(".w-side"), img: el.querySelector("img"), on: false, at: -1e9, near: false, box: [0, 0, 0, 0], sx: 0, sy: 0, fx: 0, fy: 0 }));
  const words = blocks.map(() => [0, 0, 0, 0, 0]), out = { x: 0, y: 0, k: 1 }, xy = [0, 0];
  let P = null, W = 0, H = 0, D = 1, live = false, loaded = false, drawn = 0, lastPan = NaN, calmT = 0, clock = 0, now = -1, was = { way: 0 };
  const calm3 = document.documentElement.hasAttribute("data-way-mid");   /* 進和退用同一條線：離開的卡片不會一格亮一格暗（2026-12-30）*/
  let on = [0, 0];
  const place = (x, y, way) => { if (sea && sea.place) { const r = sea.place(x, y, out) || out; return r; } P.place(x, y, way, xy); out.x = xy[0]; out.y = xy[1]; return out; };

  /* 每一行的高度、行距都取整數點：每一行的字才一樣利 */
  const rows = $$(".w-row"), whole = v => Math.round(parseFloat(v) * D) / D + "px", ROW = ["paddingTop", "paddingBottom", "marginTop", "marginBottom"];
  function crisp() {
    for (const r of rows) { for (const k of ROW) r.style[k] = ""; r.firstChild.style.lineHeight = ""; }
    const m = rows.map(r => { const c = getComputedStyle(r); return [...ROW.map(k => whole(c[k])), whole(getComputedStyle(r.firstChild).lineHeight)]; });
    rows.forEach((r, i) => { ROW.forEach((k, j) => { r.style[k] = m[i][j]; }); r.firstChild.style.lineHeight = m[i][4]; });
  }
  /* ---------- 尺寸：只有換大小的時候讀版面 ---------- */
  function resize(w = innerWidth, h = innerHeight) { fit(w, h); read(); }
  function fit(w, h) {   /* 只算，不讀版面 */
    W = w; H = h; D = devicePixelRatio || 1; P = plan(w, h); const u = P.u, set = (k, v) => root.style.setProperty(k, v.toFixed(2) + "px"), wide = P.kind === "wide";
    root.dataset.kind = P.kind; root.toggleAttribute("data-mid", !!P.mid);
    set("--f-title", wide ? Math.max(36, 56 * u) : P.kind === "tall" ? 45 * u : 35 * u); set("--f-lead", wide ? Math.max(16, 20.5 * u) : Math.max(16, 17.5 * u)); set("--f-body", wide ? Math.max(13.5, 14.5 * u) : Math.max(13.5, 14.5 * u));
    set("--f-name", wide ? Math.max(28, 40 * u) : P.kind === "tall" ? 36 * u : 30 * u); set("--f-tag", wide ? Math.max(15, 17 * u) : 16 * u); set("--f-keys", Math.max(12, 13 * u)); set("--f-mono", Math.max(11, 11.5 * u)); set("--f-path", P.kind === "tall" ? Math.min(11.5 * u, w * .0268) : Math.max(11, 11.5 * u));
    const mono = Math.max(11, 11.5 * u), big = wide ? Math.max(36, 56 * u) : P.kind === "tall" ? 45 * u : 35 * u; root.style.setProperty("--w-top", Math.round(mono * 1.2 + big * .34) + "px");   /* 上面那行小字拿掉了，標題還是站在原本的高度 */
    set("--r", P.stops[0].r * h); set("--g", P.stops[0].ring * h); lastPan = NaN;
  }
  function read() {
    const h = H, u = P.u, wide = P.kind === "wide"; crisp();
    /* 字塊相對於自己那一點的位置 */
    for (const b of blocks) {
      const n = b.words, s = P.stops[b.i - 1], gap = s ? (s.ring * h) + 12 * u : 0; n.style.left = n.style.right = n.style.top = n.style.bottom = "auto";
      if (!s) { n.style.left = "0px"; n.style.top = "0px"; }
      else { const lx = s.side === "right" ? gap + 26 : -(wide ? 64 * u : P.kind === "tall" ? s.x0 !== undefined ? s.x0 * h : s.r * h : 0); n.style.left = lx + "px"; if (s.side === "below") n.style.top = "0px"; else if (s.side === "above") n.style.bottom = "0px"; else n.style.top = "0px"; }
      b.w = n.offsetWidth; b.h = n.offsetHeight; if (P.mid) n.style.left = -Math.round(b.w * D / 2) / D + "px";   /* 置中：字塊的正中間就是那一點 */ b.x0 = parseFloat(n.style.left) || 0;
      /* 字塊釘在自己那一列的水上：先算它在讀的時候要站的地方，再換成水面上的點 */
      if (!s) { b.ax = P.title.x; b.ay = P.title.y + b.h / 2 / h; b.oy = -b.h / 2; b.x = b.ax; b.y = b.ay; b.pin = P.un(P.title.sx, b.ay, 0); }
      else { const way = P.ways[b.i], c = P.place(s.x, s.y, way), cy = s.side === "below" ? c[1] + gap + b.h / 2 : s.side === "above" ? c[1] - gap - b.h / 2 : c[1]; b.ay = cy / h; b.oy = s.side === "above" ? b.h / 2 : -b.h / 2; b.pin = P.un(c[0] / h, b.ay, P.pan(way)); b.rest = way; }
    }
    lastPan = NaN;
  }

  /* ---------- 照片：捲動可以用了才載，解好碼、先看不見地畫一次 ---------- */
  const nap = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
  /* rush：手沒停過、已經捲到球落下前，就不等手停，馬上預演完。painted：每一段字和照片都看不見地畫過一次了 */
  let rush = () => false, painted; const seen = new Promise(r => painted = r);
  /* 這些字自己要用的字型：樣式表到了，再等用到的那幾塊 */
  let inked = false; const ink = async () => {
    await Promise.all([...document.querySelectorAll('link[rel="stylesheet"]')].filter(l => /fonts\.googleapis/.test(l.href) && l.media && l.media !== "all").map(l => new Promise(r => { l.addEventListener("load", r); l.addEventListener("error", r); })));
    const t = [...new Set(root.textContent)].join(""); await Promise.all(['300 40px "DM Sans"', '400 16px "DM Sans"', '500 16px "DM Sans"', '400 12px "RU Mono"', '400 16px "Noto Sans TC"', '500 16px "Noto Sans TC"'].map(f => document.fonts.load(f, t))); inked = true;
  };
  async function first() {
    if (loaded) return; loaded = true;
    const pics = Promise.all(blocks.map(b => { if (!b.img) return; b.img.src = `${HERE}${STOPS[b.i - 1].pic}-480.webp`; return b.img.decode().catch(() => { }); }));
    await Promise.race([Promise.all([pics, ink().catch(() => { }), ahead]), nap(9000)]); await idle?.(); if (live) return painted();
    read(); root.classList.add("is-ready"); await frame(); await idle?.(); if (live) return painted();
    /* 載入畫面還蓋著：照真的樣子擺出來畫一次（半透明的一次、不透明的一次，瀏覽器是兩種畫法）。已經開場了：濃度壓到幾乎是零再畫 */
    const play = async cls => { poses(); for (const b of blocks) { b.see = .5; b.el.style.opacity = .5; } root.classList.add(cls); await frame(); await frame(); for (const b of blocks) if (!live) { b.el.classList.add("is-on", "is-hit"); await frame(); await frame(); } await nap(cls === "is-dry" ? 900 : 140); await frame(); if (!live) for (const b of blocks) b.el.style.opacity = ""; await frame(); await frame(); if (cls !== "is-dry" && !live) root.classList.remove(cls); endDry(true); };
    if (!await app.behind?.do(() => play("is-live"), true)) await play("is-dry"); dry = true; painted();
  }
  /* 排練的時候每一塊站在畫面裡 */
  const poses = () => { for (const b of blocks) { const s = P.stops[b.i - 1], r = place(b.pin, b.ay, 0), x = Math.min(r.x, W * .7); b.el.classList.add("is-near"); if (s) { const q = place(s.x, s.y, 0); put(b.disc, Math.min(q.x, W * .7), q.y, b, "d"); put(b.side, x, r.y + b.oy, b, "s"); } else put(b.el, x, r.y + b.oy, b, "s"); } };
  /* 海備好了：接上來。字型那時候才到齊的話，再量一次 */
  async function join(s) { sea = s; lastPan = NaN; if (!inked) { inked = true; await idle?.(); resize(W, H); } }
  async function begin() {
    if (ahead) return first();
    if (loaded) return; loaded = true;
    for (const b of blocks) if (b.img) { b.img.src = `${HERE}${STOPS[b.i - 1].pic}-480.webp`; try { await b.img.decode(); } catch { } if (!rush()) await nap(60); }
    try { await document.fonts.ready; } catch { } resize(W, H);
    root.classList.add("is-ready"); if (live) return painted();
    for (let i = 0; i < 40 && app.S && app.S.moving && !rush(); i++) await nap(120); if (live) return painted(); 
    poses();
    for (const b of blocks) { b.see = .5; b.el.style.opacity = .5; } root.classList.add("is-dry"); await frame(); await frame(); for (const b of blocks) if (!live) { b.el.classList.add("is-on", "is-hit"); await nap(rush() ? 34 : 60); } await frame(); await frame(); painted(); if (!live) await nap(1500); if (!live) for (const b of blocks) b.el.classList.remove("is-on", "is-hit"); if (!live) await nap(620); endDry(); dry = true;
  }

  let dry = false; const endDry = now => { if (!now && !root.classList.contains("is-dry")) return; root.classList.remove("is-dry"); for (const b of blocks) { b.see = 1; b.el.style.opacity = ""; } for (const b of blocks) if (!b.on) { b.el.classList.remove("is-on", "is-hit"); if (!live) b.el.classList.remove("is-near"); b.near = false; } };
  const go = way => app.goWay ? app.goWay(way) : app.go && app.go(1.225 + way * .575);
  blocks.forEach(b => { if (!b.i) return; const k = b.el.querySelector(".w-photo"); k.addEventListener("click", () => go(P.ways[b.i])); k.addEventListener("pointermove", e => { if (e.pointerType === "mouse" && (e.movementX || e.movementY)) k.classList.add("is-hov"); }); k.addEventListener("pointerleave", () => k.classList.remove("is-hov"));   /* 滑鼠真的動了才放大：照片自己從停著的游標底下滑過去時不重畫，不然會頓一下 */ k.addEventListener("focus", () => { if (k.matches(":focus-visible")) go(P.ways[b.i]); }); });

  function turn(b, on, t) {
    if (b.on === on) return; b.on = on; b.at = t; b.el.classList.toggle("is-on", on); b.hit = false; if (!on) b.el.classList.remove("is-hit");
  }

  /* open 0–1：開口張到哪裡；那一圈過了整塊才輪到它。news 0–1：雲進來，全部退 */
  function track() {
    on = P.kind !== "none" && app.S ? onward(app.S.p, window.V4?.end?.E?.t || 0, P.a) : [0, 0];
    if(still) on[1]=0;
    sea?.onward?.(on[0],on[1]);
  }
  function update({ way = 0, open = 1, news = 0, dt = .016, time } = {}) {
    clock += dt; const t = clock, here = open > .02 && news < .6;
    if (here !== live) { live = here; root.classList.toggle("is-live", here); if (!here) for (const b of blocks) { turn(b, false, t); } if (here) { if (!loaded) begin(); endDry(); } }
    if (!live) { drawn = open > .5 ? 1 : 0; return; }
    const pan = P.pan(way) + on[0], moving = Math.abs(pan - lastPan) * H > .04; lastPan = pan; was.way = way;
    const R = open < 1 && sea && sea.radius ? sea.radius(open) : open >= 1 ? 1e9 : ease(open) * Math.hypot(W, H) * .52, wide = P.kind === "wide";
    let active = -1, best = 1e9;
    /* 路上的光現在流到哪裡（x）：照片等光到了才醒 */
    const last = P.stops[3].x, head = wide ? Math.min(pan + .62 * P.a, last) + on[0] * 1.9 : P.stops[0].x + (last - P.stops[0].x) * clamp((way - .25) / .75) - (way < .25 ? (.25 - way) * 4 * P.a * .7 : 0) + on[0], lit = head - (1 - ease(drawn)) * 1.1 * Math.max(1, P.a * .6);
    for (const b of blocks) {
      const s = P.stops[b.i - 1]; let px, py;
      /* 照片 */
      if (s) { const r = place(s.x, s.y, way); px = r.x; py = r.y; } const q = place(b.pin, b.ay, way); let wx = q.x, wy = q.y, size = 1;
      /* 鏡頭升高的時候：照片跟著水面變小，字維持原來的大小、跟著自己的照片走 */
      if (s && on[1] > 0) { const w2 = way + on[0] / P.total, a0 = P.place(s.x, s.y, w2, xy)[0], a1 = xy[1], c0 = P.place(b.pin, b.ay, w2, xy)[0]; wx = px + c0 - a0; wy = py + xy[1] - a1; size = 1 / (1 + on[1]); }
      const ref = s ? px : wx, near = ref > -W * .45 && ref < W * 1.45; if (near !== b.near) { b.near = near; b.el.classList.toggle("is-near", near); } if (!near) { turn(b, false, t); continue; }
      /* 停下來時對齊到整數像素，字才最利；動的時候跟著水 */
      const fx = moving ? 0 : Math.round(wx * D) / D - wx, k = Math.min(1, dt * 6); b.fx += (fx - b.fx) * (moving ? k * 1.6 : k);
      const X = wx + b.fx, Y = Math.round((wy + b.oy) * D) / D;
      /* 整塊的框（照片＋字） */
      const x0 = wx + b.x0, x1 = x0 + b.w, y0 = s && s.side === "above" ? wy + b.oy - b.h : wy + b.oy, y1 = y0 + b.h, g = s ? s.ring * H : 0, L = s ? Math.min(x0, px - g) : x0, Rr = s ? Math.max(x1, px + g) : x1, T = s ? Math.min(y0, py - g) : y0, B = s ? Math.max(y1, py + g) : y1;
      const w4 = words[b.i]; w4[0] = x0; w4[1] = y0; w4[2] = x1; w4[3] = y1;
      let ok; const h = b.on ? 1 : 0;
      if (wide) { const left = s ? 60 - 30 * h : P.title.sx * H - (h ? Math.max(34, W * .026) : 8), right = W - 20 + 14 * h; ok = L > left && Rr < right; }
      else if (P.mid) { const d = Math.abs(way - P.ways[b.i]) * P.total * H + (on[0] > .012 ? on[0] * H * 2.4 : 0), come = d < b.d - .02; b.d = d; ok = h ? d < W * (come ? .31 : .17) : d < W * (come ? .28 : .14); }   /* 置中：正在靠近的早一點出來，正在離開的碰到邊以前就退（2026-12-30）*/
      else { const d = Math.abs(way - P.ways[b.i]) * P.total * H + (on[0] > .012 ? on[0] * H * 2.4 : 0); ok = d < W * (h && !calm3 ? .13 : .17) || P.ways[b.i] > way && d < W * .36 && Rr < W - (h ? 0 : 8); }   /* 從右邊來的：整塊都在畫面裡就先出來，中間不會空太久（2026-12-30）*/
      const far = Math.max(Math.hypot(L - W / 2, T - H / 2), Math.hypot(Rr - W / 2, T - H / 2), Math.hypot(L - W / 2, B - H / 2), Math.hypot(Rr - W / 2, B - H / 2));
      /* 濃度跟著開口：整塊都在圓裡面才看得見；往回捲，圓縮到以前就已經沒有了 */
      const see = open >= 1 ? 1 : Math.round(ease((R - far) / H / .12) * ease((open - .64) / .16) * 100) / 100; if (see !== b.see) { b.see = see; b.el.style.opacity = see === 1 ? "" : see; }
      ok = ok && (open >= 1 || open > .64 && far < R * (h ? 1 : .96)) && news < (b.i === 4 && wide ? .22 : .05) + .03 * h;
      /* 第一個畫面一個接一個：標題 → 研究 → 科技 */
      if (ok && !b.on && b.i && way < .06) { const a = blocks[b.i - 1]; if (a.near && (b.i > 1 || wide) && (!a.on || t - a.at < (b.i === 1 ? .22 : .28))) ok = false; }
      turn(b, ok, t);
      /* 看得到（或還在淡出）的才寫位置；已經退場的不用每一格更新 */
      if (b.on || t - b.at < 1.1) { if (s) { put(b.disc, px, py, b, "d", size); put(b.side, X, Y - 0, b, "s"); } else put(b.words.parentNode, X, Y, b, "s"); }
      if (b.on && s && !b.hit && t - b.at > .5 && (wide ? s.x - s.ring < lit : Math.abs(px - W * .4) < W * .24)) { b.hit = true; if (!still) { b.el.classList.add("is-hit"); if (sea && sea.shock) sea.shock(s.x, s.y); } }
      w4[4] += ((b.on ? 1 : 0) - w4[4]) * Math.min(1, dt * 4);
      const d = Math.abs(way - P.ways[b.i]); if (b.on && d < best - 1e-6) { best = d; active = b.i; }
    }
    now = active;
    /* 點線：開口張完以後自己從左邊畫進來一次 */
    drawn = clamp(drawn + (open > .82 ? dt / 1.9 : -dt / .5)); if (still) drawn = open > .82 ? 1 : 0;
    if (sea) {
      if (sea.head) sea.head(head, ease(drawn));
      if (sea.calm) sea.calm(words);
    }
  }
  const put = (e, x, y, b, k, z = 1) => { const s = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${z === 1 ? "" : ` scale(${z.toFixed(3)})`}`; if (b["_" + k] !== s) { b["_" + k] = s; e.style.transform = s; } };

  ahead ? fit(innerWidth, innerHeight) : resize(); app.on ? app.on("ready", begin) : begin(); if (ahead || app.S && app.S.ready) begin();
  return { root, track, update, resize, join, warm: f => { if (f) rush = f; begin(); return seen; }, words, blocks, get dry() { return dry; }, get plan() { return P; }, get rests() { return P.rests; }, get active() { return now; }, get way() { return was.way; },
    /* 手機和鍵盤：從現在的地方往 dir 走到下一個停的地方；沒有了就回 null（B 接著去新聞或退回開口） */
    step(dir, from = was.way) { const r = P.rests; return dir > 0 ? r.find(x => x > from + .04) ?? null : r.findLast(x => x < from - .04) ?? null; } };
}
export default createWay;
