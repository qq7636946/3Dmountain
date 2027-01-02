/* 首頁的輕量版（2027-01-02）：瀏覽器完全不能跑 3D 的時候才用（平常連線不好會自己重來，不會走到這裡）。
   背景是水下那一張圖，文案跟正式的頁面同一份，往下捲就看得完；不出現任何「沒有載完、請重新整理」的字 */
import { TITLES, CARDS, LOGO, svg } from "../index-v4/ui/data.js";
import { REASONS, INTRO } from "../index-v4/ui/why.js";
import { GLOBE, PRIN, ONE } from "../index-v4/end/page.js";
const head = en => `<em>${en[0]}</em> ${en.slice(1).join(" ")}`, row = (en, zh, p) => `<div><dt lang="en">${en}</dt><dd>${zh}</dd><dd>${p.replaceAll("|", "，")}</dd></div>`, part = (en, zh, body = "") => `<section><h2 class="v4-head" lang="en">${head(en)}</h2><p class="v4-lead">${zh}</p>${body}</section>`;
export function light(links) {
  if (document.getElementById("fi-light")) return; const at = f => new URL("../turn/" + f, import.meta.url).href, box = document.createElement("div"), css = document.createElement("style");
  css.textContent = `#fi-light{position:fixed;inset:0;z-index:2147483640;overflow:auto;touch-action:pan-y;overscroll-behavior:contain;color:#f4f9fc;text-align:center;background:#16324c url("${at("home.webp")}") center/cover no-repeat;animation:fi-light-in .8s linear}@keyframes fi-light-in{from{opacity:0}}@media (max-aspect-ratio:4/5){#fi-light{background-image:url("${at("home-m.webp")}")}}
#fi-light .lt-top{min-height:100vh;min-height:100svh;display:grid;align-content:center;justify-items:center;gap:22px;padding:40px 24px;box-sizing:border-box}#fi-light .lt-logo svg{width:min(64vw,260px);height:auto;display:block;margin-bottom:10vh}#fi-light h1{margin:0;font-size:clamp(30px,8vw,56px)}#fi-light p{margin:0}#fi-light em{color:var(--acc,#9fdcf2);font-style:normal}#fi-light nav{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:20px;max-width:520px}#fi-light nav a{color:inherit;text-decoration:none;display:inline-flex;align-items:center;gap:12px;box-sizing:border-box;height:42px;padding:0 20px;font-size:14px;letter-spacing:.06em}#fi-light nav a svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.4}
#fi-light main{background:linear-gradient(rgb(14 38 62/0),rgb(14 38 62/.72) 120px);padding:60px 24px 90px}#fi-light section{max-width:860px;margin:0 auto 76px}#fi-light section>p{margin:12px auto 0;max-width:40em}#fi-light dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:30px 36px;margin:34px 0 0}#fi-light dt{font-weight:500;letter-spacing:.06em}#fi-light dd{margin:8px 0 0;line-height:1.8;opacity:.9}`;
  const T = TITLES.filter(t => t.zh), map = T[T.length - 1];
  box.id = "fi-light"; box.className = "is-tc"; box.tabIndex = 0; box.style.outline = "none";
  box.innerHTML = `<div class="lt-top"><span class="lt-logo">${LOGO}</span><h1 class="v4-head" lang="en">${head(T[0].en)}</h1><p class="v4-lead">${T[0].zh}</p><nav aria-label="網站導覽">${links.map(([zh, href]) => `<a class="v4-pill v4-glass" href="${href}">${zh}${svg("go")}</a>`).join("")}</nav></div>
  <main>${part(map.en, map.zh, `<dl>${CARDS.map(c => row(c.en.join(" "), c.name, c.zh)).join("")}</dl>`)}${part(INTRO.en, INTRO.s, `<dl>${REASONS.map(r => row(r.t, r.s, r.b)).join("")}</dl>`)}${part(GLOBE.en, GLOBE.s, `<p class="v4-body">${GLOBE.b}</p>`)}${part(PRIN.en, PRIN.s, `<dl>${ONE.map(([, en, zh, p]) => row(en, zh, p)).join("")}</dl>`)}</main>`;
  for (const id of ["ui", "story", "end"]) { const n = document.getElementById(id); if (n) n.inert = true; }
  document.head.append(css); document.body.append(box); document.getElementById("loader")?.remove(); document.getElementById("turn-load")?.remove(); box.focus({ preventScroll: true });
}
