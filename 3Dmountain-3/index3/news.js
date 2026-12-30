/* 最新消息的字，和手機「一撥一站」（2026-12-29，index3）。
   為何選擇那一段在 way.js；這裡只剩 LATEST NEWS（樣子沿用 why.css 和頁面裡的 #story .news）。 */
export const LATEST = { en: ["LATEST", "NEWS"], s: "最新消息", b: "分享公司動態、產業觀察與公益實踐，持續了解恒灝的思考與行動。", go: "查看最新消息", href: "news.html" };
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, cut = s => s.split(/(?<=，)/).map(x => `<span class="v4-l">${x}</span>`).join("");
const ARROW = `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2.5 8h10.4M9 3.9 13.1 8 9 12.1"/></svg>`;
export function createStory(app) {
  const root = document.getElementById("story"), still = !!app.still; let k = 0, op = -1, live = false, hold = null;
  root.insertAdjacentHTML("beforeend", `<section class="news" aria-labelledby="news-title" inert><div class="news-box" data-news><div class="news-words"><h2 id="news-title" class="v4-title" lang="en"><em>${LATEST.en[0]}</em> ${LATEST.en[1]}</h2><p class="v4-lead">${LATEST.s}</p><p class="v4-body">${cut(LATEST.b)}</p></div><a class="v4-pill v4-glass is-go" href="${LATEST.href}"><span>${LATEST.go}</span>${ARROW}</a></div></section>`);
  const news = root.querySelector(".news"), words = root.querySelector(".news-words"), link = root.querySelector(".news a");
  /* 字先用幾乎看不見的濃度畫一次，第一次出現才不會頓 */
  /* 載入畫面還蓋著的時候照真的樣子畫一次；來不及的話，開場後再用看不見的濃度畫 */
  async function warm(idle) { const frame = () => new Promise(r => requestAnimationFrame(r)), show = v => { for (const e of [words, link]) e.style.opacity = v; };
    if (await app.behind?.do(async () => { show(.5); await frame(); await frame(); show(1); await frame(); await frame(); await frame(); show(""); op = -1; })) return;
    for (const e of [words, link]) { await idle?.(); e.classList.add("is-warm"); await frame(); await frame(); await frame(); e.classList.remove("is-warm"); await frame(); } }
  /* 自己的淡入 × 雲關起來的程度（f.words） */
  function update(f) {
    const near = f.p > 1.7 && f.stage !== "earth"; if (!near && !live) return; live = near;
    const want = near && f.p > 1.922 ? 1 : 0; k += clamp(want - k, -f.dt / .4, f.dt / .8); if (still || !near) k = want;
    const e = k * k * (3 - 2 * k) * (f.words ?? 1), o = e < .004 ? 0 : e > .996 ? 1 : Math.round(e * 250) / 250;
    if (o !== op) { if (o > .5 !== op > .5 || op < 0) news.inert = o <= .5; op = o; words.style.opacity = link.style.opacity = o; }
  }
  /* 手機：手指離開時走到滑的方向的下一站，一滑就是一站，不會停在落海或開口的中間 */
  const FROM = 1.036, stops = () => app.STOPS.filter(s => s.p !== null && s.p >= FROM).map(s => s.p);
  addEventListener("pointerdown", e => { hold = e.pointerType === "touch" && e.isPrimary && !e.target.closest?.("[data-scroll],[role=dialog]") ? { y: e.clientY, p: app.S.target } : null; }, { passive: true });
  addEventListener("pointerup", e => { const h = hold, S = app.S; hold = null; if (app.hand /* 頁面自己管手指（2026-12-30，index.html 的 byHand）*/ || !h || !e.isPrimary || !S.ready || S.menu || S.explore || S.later || S.busy) return; const d = h.y - e.clientY, to = S.target; if (Math.abs(d) < 24 || (d > 0 ? to : h.p) < FROM - .02 || d > 0 && to > 1.998) return;
    const all = [...new Set(stops())], go = d > 0 ? all.find(x => x > h.p + .02) : all.findLast(x => x < h.p - .02); if (go && Math.abs(go - to) > .002) app.go(go); }, { passive: true });
  return { update, warm };
}
