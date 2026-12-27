/* 四條河在一個畫面介紹（2026-12-26，網址 ?card=coast）：鏡頭從海上回頭看，四個河口剛好排開，圓照片從各自的河口浮上來。
   走到 p 1（投資策略）：照片、名稱、一句介紹；滑過去那一張張大。再往下捲，第一張照片就從河口飛出來，變成第一項的大圓圖（why.js）；點哪一張就直接到那一項。
   橫的畫面跟著河口走；直的畫面（手機、平板）排成兩欄，站在海面上。每一格只寫 transform，不讀版面。樣子在 coast.css */
import { CARDS, PLACES } from "./data.js";
/* 四個河口（海面上，由左到右）；wave：浮上來的次序 */
const MOUTHS = [["public", 43, -50], ["private", 15.4, -51], ["derivatives", -8.4, -51], ["ai", -41, -50]];
const IN = [.955, 1.078], SAY = [.968, 1.078], KEEP = .003, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), cut = s => s.split(/(?<=，)/).map(t => `<span class="v4-l">${t}</span>`).join("");
export function createCoast(app, { ui, V, on, RING, SHOT, before, under }) {
  const S = app.S, el = Object.assign(document.createElement("section"), { className: "co" }); el.setAttribute("aria-label", "投資策略");
  const shade = Object.assign(document.createElement("div"), { className: "co-shade" }); shade.setAttribute("aria-hidden", "true"); under.after(shade);   /* 壓暗的那一層要在標題後面 */
  el.innerHTML = MOUTHS.map(([id], i) => { const c = CARDS.find(c => c.id === id), n = PLACES.find(p => p.id === id); return `<button type="button" class="co-one" tabindex="-1" data-id="${id}" aria-label="${n.zh}：${c.zh}" style="--i:${i}"><span class="co-lens" aria-hidden="true"><span class="co-rip"><svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="54" pathLength="226"/></svg><i></i><i></i></span><span class="co-pic">${SHOT(id, "-dot")}</span>${RING(110, "co-arc")}</span><span class="co-text"><b>${n.zh}</b><small lang="en">${n.en}</small><span class="co-say">${cut(c.zh)}</span></span></button>`; }).join("");
  before.after(el);
  const M = MOUTHS.map(([id, x, z], i) => ({ id, x, y: 0, z, el: el.children[i], sx: "", sy: "" })), spot = { x: 0, y: 0, z: 0 }; let over = null, pin = null, late = 0, grid = false, cells = [];
  for (const n of el.querySelectorAll("img")) { n.src = n.dataset.src; n.decode().then(() => n.classList.add("is-in"), () => { }); }
  /* 直的畫面：兩欄，站在海岸下面的海上。中心的位置（螢幕的幾成）。手機的標題在下面，所以矮的手機兩排靠近一點 */
  function measure() { grid = V.w / V.h < 1.2; el.classList.toggle("is-grid", grid); shade.classList.toggle("is-grid", grid); const low = V.h <= 740, a = V.phone ? V.h * (low ? .342 : .385) : V.h * .385, b = V.phone ? clamp(V.h * (low ? .188 : .178), 112, 158) : V.h * .172; cells = MOUTHS.map((m, i) => [V.w * (.5 + (i % 2 ? 1 : -1) * (V.phone ? .235 : .19)), a + (i >> 1) * b]); for (const m of M) m.sx = ""; }
  const pick = () => { const id = pin || over; el.classList.toggle("is-picked", !!id); for (const m of M) { on(m.el, "is-focus", m.id === id); } };
  const set = id => { pin = id; pick(); };
  for (const m of M) {
    m.el.addEventListener("pointermove", e => { if (e.pointerType === "mouse" && over !== m.id && (e.movementX || e.movementY)) { over = m.id; if (pin && pin !== m.id) pin = null; pick(); } }, { passive: true });   /* 滑鼠真的動了才算：鏡頭移動時照片從滑鼠底下經過，不會一直張開 */
    m.el.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && over === m.id) { over = null; pick(); } });
    m.el.addEventListener("focus", () => { if (m.el.matches(":focus-visible")) { over = m.id; pick(); } }); m.el.addEventListener("blur", () => { if (over === m.id && !m.el.matches(":hover")) { over = null; pick(); } });
    m.el.addEventListener("click", () => app.go(m.id));
  }
  addEventListener("keydown", e => { if (e.key === "Escape" && pin && !V.menu) { set(null); e.stopImmediatePropagation(); } }, true);
  /* 手機：四條河和河口之間一滑就飛到，不會停在空空的海上（四項以後照 why.js） */
  let at = 0, hold = null; addEventListener("pointerdown", e => { hold = e.pointerType === "touch" && e.isPrimary && !e.target.closest?.("[data-scroll],[role=dialog]") ? { y: e.clientY, p: S.target, at } : null; }, { passive: true });
  addEventListener("pointerup", e => { const h = hold; hold = null; if (!h || !e.isPrimary || !S.ready || S.menu || S.explore || S.later || S.busy) return; const d = h.y - e.clientY, to = S.target; if (Math.abs(d) < 24) return;
    if (d > 0 && h.at > .57 && h.at < .945 && h.p > .97) setTimeout(() => app.go("strategies"));   /* 還在飛就又滑一次：照樣停在河口，不跳過介紹 */
    else if (d > 0 && h.p > .53 && h.p < .97 && to > .56 && to < 1.01) app.go("strategies"); else if (d < 0 && h.p < 1.01 && h.p > .57 && to > .5) app.go("rivers"); }, { passive: true });
  function update(f) {
    const p = at = f.p, can = !(f.air >= 0 && f.air < .8) && V.shown && !S.later && !V.menu && !S.cover && !S.explore && S.rise === 1, k = el.$ison ? KEEP : 0, live = can && p > IN[0] - k && p < IN[1] + k; if (live !== !!el.$ison) { on(el, "is-on", live); if (!live) on(shade, "is-on", false); for (const m of M) m.el.tabIndex = live ? 0 : -1; if (!live) { pin = over = null; pick(); late = performance.now() + 700; } }
    if (!live && performance.now() > late) return;
    const say = p > SAY[0] - (el.$issay ? KEEP : 0) && p < SAY[1]; on(el, "is-say", say); on(shade, "is-on", live && say);
    M.forEach((m, i) => { let x, y; if (grid) [x, y] = cells[i]; else { spot.x = m.x; spot.z = m.z; const q = app.project(spot); if (!q.front) return; x = q.x; y = q.y; } const X = x.toFixed(1), Y = y.toFixed(1); if (X !== m.sx || Y !== m.sy) { m.sx = X; m.sy = Y; m.el.style.transform = `translate3d(${X}px,${Y}px,0)`; } });
  }
  /* 交給 why.js：照片從哪裡起飛（圓心、半徑）。剛離開總覽時照它當下的大小（可能正張開），從下面捲回來就用平常的大小 */
  const spotOf = m => { if (grid) return cells[M.indexOf(m)]; spot.x = m.x; spot.z = m.z; const q = app.project(spot); return [q.x, q.y]; };
  app.mouths = { get live() { return !!el.$ison; },
    take(id) { const m = M.find(m => m.id === id), n = m.el.querySelector(".co-lens"), big = +getComputedStyle(el).getPropertyValue("--big") || 1; m.o = { r: n.offsetWidth / 2 / big, y: 0 }; if (performance.now() < late) { const a = n.getBoundingClientRect(), b = m.el.getBoundingClientRect(); if (a.width > 4) m.o = { r: a.width / 2, y: a.top + a.height / 2 - b.top }; } },
    at(id) { const m = M.find(m => m.id === id), [x, y] = spotOf(m); return { x, y: y + m.o.y, r: m.o.r }; },
    hold(id) { for (const m of M) { const h = m.id === id; if (m.held && !h) { m.el.classList.add("is-back"); setTimeout(() => m.el.classList.remove("is-back"), 500); } if (h) m.el.classList.remove("is-back"); if (m.held !== h) { m.held = h; m.el.classList.toggle("is-held", h); } } } };
  return { el, shade, measure, update, show: id => set(id) };
}
