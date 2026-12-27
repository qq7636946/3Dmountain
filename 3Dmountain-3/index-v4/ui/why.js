/* 海岸上的文案：WHY FINNOVATION、四個理由、LATEST NEWS（2026-12-26）
   鏡頭沿著海岸往右走，字和照片站在海面上、跟著往左退；照片比字近一點，所以走得快一點。
   照片裡的畫面往回慢一點點，像從圓窗看出去。每一格只寫 transform（和新聞的 opacity），不讀版面。淡入淡出是 CSS 的 opacity，一律一樣。 */
import { CARDS, PLACES } from "./data.js";
const BASE = new URL("./img/", import.meta.url).href;
/* 名字要跟 app.STOPS 一樣；p 是停下來的地方 */
export const REASONS = [
  { id: "research", p: 1.34, no: "01.", t: "RESEARCH", s: "深度研究，理解價值", b: "從資料、產業與市場脈絡出發，讓每一個判斷都有清晰的依據", k: ["資料研究", "產業脈絡", "價值判斷"], alt: "團隊共同分析市場資料與研究圖表" },
  { id: "technology", p: 1.5, no: "02.", t: "TECHNOLOGY", s: "以科技，拓展洞察", b: "連結資料分析與金融專業，將複雜訊號轉化為可驗證的投資思考", k: ["資料分析", "模型驗證", "金融專業"], alt: "商業建築的結構與秩序" },
  { id: "discipline", p: 1.66, no: "03.", t: "DISCIPLINE", s: "以紀律，面對變化", b: "持續檢視風險、假設與條件，在變動的市場中維持決策的一致性", k: ["風險檢視", "條件驗證", "決策紀律"], alt: "企業團隊共同討論發展規劃" },
  { id: "partnership", p: 1.82, no: "04.", t: "PARTNERSHIP", s: "以長期，陪伴成長", b: "讓知識、資本與企業彼此連結，從共同理解走向長期價值", k: ["知識連結", "資本支持", "長期成長"], alt: "金融市場價格與交易圖表" }
];
export const INTRO = { en: ["WHY", "FINNOVATION"], s: "以科技洞察市場，以紀律創造長期價值", b: "恒灝聚焦量化研究、公開市場、成長型企業與金融工具，透過資料分析、產業理解與風險管理，建立穩健且多元的投資布局" };
export const LATEST = { en: ["LATEST", "NEWS"], s: "最新消息", b: "分享公司動態、產業觀察與公益實踐，持續了解恒灝的思考與行動。", go: "查看最新消息", href: "news.html" };
/* 河口版（?card=coast）：同一個版面換成四大投資，由左到右四個河口。沒有「為何選擇」那一站，從河口的總覽直接接第一項；
   第一句是投資策略那一句，第二句和小標是「投資項目」內頁用的。pic：照片用哪一張（和總覽的小圓圖同一張） */
const COAST = new URLSearchParams(location.search).get("card") === "coast";
const FOUR = [["public", 2, "EQUITIES", "從資料、產業與市場脈絡出發，讓每一個判斷都有清晰的依據", ["資料研究", "產業脈絡", "價值判斷"]], ["private", 3, "PRE-IPO", "讓知識、資本與企業彼此連結，從共同理解走向長期價值", ["知識連結", "資本支持", "長期成長"]],
  ["derivatives", 4, "DERIVATIVES", "持續檢視風險、假設與條件，在變動的市場中維持決策的一致性", ["風險檢視", "條件驗證", "決策紀律"]], ["ai", 1, "AI QUANT", "連結資料分析與金融專業，將複雜訊號轉化為可驗證的投資思考", ["資料分析", "模型驗證", "風險檢視"]]]
  .map(([id, pic, tab, more, k], i) => { const c = CARDS.find(c => c.id === id); return { id, pic, tab, k, p: REASONS[i].p, no: REASONS[i].no, t: `<em>${c.en[0]}</em> ${c.en[1]}`, s: PLACES.find(p => p.id === id).zh, b: [c.zh, more], alt: REASONS[pic - 1].alt }; });
const LIST = COAST ? FOUR : REASONS, WHY = COAST ? 1 : 1.16, NEWS = 2, SHOW = .068, KEEP = .004;   /* 離站多遠還看得到字；KEEP：在邊界上不要閃 */
/* 每一站在這條橫帶上的位置（幾個螢幕寬）。開頭那段鏡頭主要是往前，所以走得少 */
const X = [0, .46, 1.18, 1.9, 2.62], STOP = [WHY, ...LIST.map(r => r.p)], NEAR = 1.14;
/* 兩站之間字走了多少：離站、到站都慢（停在站的附近，字就已經站好了），中間跟著鏡頭快起來 */
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, pace = v => { const t = clamp((v - .12) / .76); return t * t * t * (t * (t * 6 - 15) + 10); };
/* 只在逗號後面換行，不會留下一兩個字 */
const cut = s => s.split(/(?<=，)/).map(x => `<span class="v4-l">${x}</span>`).join("");
const ARROW = `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2.5 8h10.4M9 3.9 13.1 8 9 12.1"/></svg>`;

export function createStory(app) {
  const root = document.getElementById("story"), still = !!app.still;
  root.innerHTML = `<section class="why${COAST ? " is-four" : ""}" ${COAST ? `aria-label="四大投資"` : `aria-labelledby="why-title"`}>
  <div class="why-shade" aria-hidden="true"></div>
  ${COAST ? "" : `<div class="why-p why-intro"><div class="why-words"><h2 id="why-title" class="v4-title" lang="en"><em>${INTRO.en[0]}</em> ${INTRO.en[1]}</h2><p class="v4-lead">${cut(INTRO.s)}</p><p class="v4-body">${cut(INTRO.b)}</p></div></div>`}
  ${LIST.map((r, i) => `<article class="why-p why-r${i % 2 ? "" : " is-flip"}"><div class="why-words"><span class="v4-num why-no">${r.no}</span><h3 class="v4-title" lang="en">${r.t}</h3><p class="v4-lead">${cut(r.s)}</p><p class="v4-body">${COAST ? r.b.map(b => `<span class="why-line">${cut(b)}</span>`).join("") : cut(r.b)}</p><p class="v4-note why-tags">${r.k.map(k => `<span>${k}</span>`).join("<i>·</i>")}</p></div><div class="why-photo"><img alt="${r.alt}" width="742" height="640" decoding="async"></div></article>`).join("")}
  <ol class="why-row" inert>${LIST.map((r, i) => `<li>${i ? `<i><b></b></i>` : ""}<button type="button" lang="en"${r.tab ? ` aria-label="${r.s}"` : ""}>${r.tab || r.t}</button></li>`).join("")}</ol>
</section>
<section class="news" aria-labelledby="news-title" inert><div class="news-box" data-news><div class="news-words"><h2 id="news-title" class="v4-title" lang="en"><em>${LATEST.en[0]}</em> ${LATEST.en[1]}</h2><p class="v4-lead">${LATEST.s}</p><p class="v4-body">${cut(LATEST.b)}</p></div><a class="v4-pill v4-glass is-go" href="${LATEST.href}"><span>${LATEST.go}</span>${ARROW}</a></div></section>`;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const row = $(".why-row"), shade = $(".why-shade"), names = $$(".why-row button"), bars = $$(".why-row b"), news = $(".news"), nWords = $(".news-words"), nLink = $(".news a");
  /* 五塊：開頭＋四個理由。河口版的開頭是總覽（coast.js），這裡留一個空位 */
  const FIRST = COAST ? 1 : 0, P = [...COAST ? [{ p: WHY }] : [], ...$$(".why-p").map((el, i) => ({ el, words: el.firstElementChild, photo: el.querySelector(".why-photo"), img: el.querySelector("img"), p: STOP[i + FIRST], on: false, x: NaN }))];
  let W = innerWidth, H = innerHeight, at = -2, k = 0, op = -1, fill = [-1, -1, -1], rowOn = false, dim = false, live = false, begun = false;
  names.forEach((b, i) => b.addEventListener("click", () => app.go(LIST[i].id)));

  /* 照片：捲動可以用了才載，解好碼再放進畫面；接著一塊一塊用幾乎看不見的濃度先畫一次（盡量等手停下來），之後第一次出現才不會頓 */
  const nap = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
  async function begin() { if (begun) return; begun = true; await nap(400);
    for (let i = 1; i < P.length; i++) { const m = P[i].img, pic = LIST[i - 1].pic || i; m.sizes = app.phone ? "190px" : "clamp(220px, min(18.6vw, 34.6vh), 464px)"; m.srcset = `${BASE}why-${pic}-360.webp 418w, ${BASE}why-${pic}-640.webp 742w`; m.src = `${BASE}why-${pic}-360.webp`; try { await m.decode(); } catch { } P[i].photo.classList.add("is-in"); await nap(60); }
    try { await document.fonts.ready; } catch { }
    for (const e of [...P.flatMap(q => [q.words, q.photo]), nWords, nLink, row, shade]) if (e) { for (let i = 0; i < 16 && app.S.moving && app.S.p < 1; i++) await nap(120); e.classList.add("is-warm"); await frame(); await frame(); await frame(); e.classList.remove("is-warm"); await nap(40); } }
  /* 照片框和襯底：載入畫面還蓋著時就先各畫一次，開場後不會頓 */
  (async () => { await frame(); for (const e of [P[1].photo, shade, P[1].words]) { e.classList.add("is-warm"); await frame(); await frame(); e.classList.remove("is-warm"); } })();
  app.on("ready", begin); if (app.S && app.S.ready) begin();

  const put = (e, x, y) => { e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; };
  /* 河口版：總覽的小圓圖從河口飛過來，變成這裡的大圓圖。捲的時候照路程走（只有第一張），點照片就照鏡頭飛了多少 */
  const ease = v => { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); }; let held = 0, slot = null;
  function carry(f) {
    const m = app.mouths, p = f.p, fly = f.air >= 0 && f.air < 1; let n = 0, k = 1; if (!m || still) return;
    if (fly) { if (f.from > .94 && f.from < 1.1) n = STOP.findIndex((s, i) => i && Math.abs(s - p) < .002); if (n < 0) n = 0; k = ease(f.air / .94); } else if (!m.live && p > 1.05 && p < 1.29) { n = 1; k = ease((p - 1.078) / .212); }
    if (n && !P[n].photo.classList.contains("is-in")) n = 0;
    if (n !== held) { if (held) P[held].photo.classList.remove("is-held"); if (n) { const q = P[n].photo; m.take(LIST[n - 1].id); slot = { x: P[n].el.offsetLeft + q.offsetLeft + q.offsetWidth / 2, y: P[n].el.offsetTop + q.offsetTop + q.offsetHeight / 2, r: q.offsetWidth / 2 }; q.classList.add("is-held"); } else P[held].photo.style.transform = ""; if (held) P[held].x = NaN; held = n; m.hold(n ? LIST[n - 1].id : null); }
    if (!n) return; const a = m.at(LIST[n - 1].id), q = P[n]; q.x = NaN;
    q.photo.style.transform = `translate3d(${((a.x - slot.x) * (1 - k)).toFixed(1)}px,${((a.y - slot.y) * (1 - k)).toFixed(1)}px,0) scale(${(a.r / slot.r * (1 - k) + k).toFixed(4)})`; }
  function update(f) { const p = f.p, near = p > 1.02 && f.stage !== "earth";
    if (!near && !live) return; live = near; if (p > .8 && !begun) begin();
    /* 現在走到橫帶的哪裡 */
    let i = 0; while (i < 3 && p > STOP[i + 1]) i++; const t = (p - STOP[i]) / (STOP[i + 1] - STOP[i]);
    const s = t <= 0 ? -1.1 * clamp(-t - .08) ** 2 : i === 3 && t >= 1 ? X[4] : X[i] + (X[i + 1] - X[i]) * pace(t), up = clamp((p - 1.82) / .18) ** 2, wait = COAST && f.air >= 0 && f.air < .62;   /* 04 之後鏡頭往上升、海岸往右上走，字跟著它 */
    let now = -1;
    if (COAST) carry(f);
    for (let n = FIRST; n < 5; n++) { const q = P[n], d = Math.abs(p - q.p), on = near && !wait && d < SHOW + (q.on ? KEEP : 0); if (on !== q.on) { q.on = on; q.el.classList.toggle("is-on", on); } if (on) now = n;
      if (!still && d < .16) { const x = (X[n] - s + (n === 4 ? up * .42 : 0)) * W, y = n === 4 ? up * H * -.2 : 0; if (x !== q.x) { q.x = x; put(q.words, x, y); if (q.photo && n !== held) { put(q.photo, x * NEAR, y * NEAR); q.img.style.transform = `translate3d(${(clamp(x / W * -.28, -.06, .06) * 86).toFixed(2)}%,0,0)`; } } } }
    /* 四個理由走到哪裡：現在這個亮起來，中間的細線跟著填滿 */
    const end = p < 1.82 + SHOW, r = near && !wait && p > (COAST ? 1.24 : WHY - .045) && end, z = COAST ? near && p > 1.078 && end : r; if (z !== dim) { dim = z; shade.classList.toggle("is-on", z); } if (r !== rowOn) { rowOn = r; row.classList.toggle("is-on", r); row.inert = !r; }
    if (now >= 0 && now !== at) { at = now; names.forEach((b, n) => { b.classList.toggle("is-now", n === now - 1); n === now - 1 ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"); }); }
    if (r) for (let n = 0; n < 3; n++) { const v = Math.round(clamp((p - STOP[n + 1]) / .16) * 400) / 400; if (v !== fill[n]) { fill[n] = v; bars[n].style.transform = `scaleX(${v})`; } }
    /* 最新消息：自己的淡入 × 雲關起來的程度（f.words） */
    const want = near && p > 1.95 ? 1 : 0, words = f.words === undefined ? 1 : f.words; k += clamp(want - k, -f.dt / .4, f.dt / .8); if (still || !near) k = want; const e = k * k * (3 - 2 * k) * words, o = e < .004 ? 0 : e > .996 ? 1 : Math.round(e * 250) / 250;
    if (o !== op) { if (o > .5 !== op > .5 || op < 0) news.inert = o <= .5; op = o; nWords.style.opacity = nLink.style.opacity = o; }
  }
  function resize(w, h) { W = w; H = h; for (const q of P) q.x = NaN; if (held) { P[held].photo.classList.remove("is-held"); held = 0; app.mouths?.hold(null); } }
  /* 手機：手指離開時走到滑的方向的下一站，一滑就是一個理由，不會停在兩站中間 */
  const ALL = [1, ...STOP, 2]; let hold = null;
  addEventListener("pointerdown", e => { hold = e.pointerType === "touch" && e.isPrimary && !e.target.closest?.("[data-scroll],[role=dialog]") ? { y: e.clientY, p: app.S.target } : null; }, { passive: true });
  addEventListener("pointerup", e => { const h = hold, S = app.S; hold = null; if (!h || !e.isPrimary || !S.ready || S.menu || S.explore || S.later || S.busy) return; const d = h.y - e.clientY, to = S.target; if (Math.abs(d) < 24 || (d > 0 ? to : h.p) < 1.01 || h.p > 1.998 || to > 1.998 && d > 0) return;
    const go = d > 0 ? ALL.find(x => x > h.p + .03) : ALL.findLast(x => x < h.p - .03); if (go && Math.abs(go - to) > .002) app.go(go); }, { passive: true });
  return { update, resize };
}
