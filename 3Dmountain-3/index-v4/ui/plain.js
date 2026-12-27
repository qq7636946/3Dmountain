/* 沒有立體畫面的時候（瀏覽器打不開 WebGL2、地形的檔案沒有來）：同一套文案改用一般文字排出來，連結照樣能按。
   文案跟正式的頁面是同一份（data.js、why.js、end/page.js），改那邊這裡就跟著變。要用到才會載。 */
import { TITLES, CARDS, LOGO, svg } from "./data.js";
import { REASONS, INTRO, LATEST } from "./why.js";
import { ONE, TWO, GLOBE, PRIN } from "../end/page.js";

const MISS = { late: "立體地景還沒有載入，請重新整理一次", part: "立體地景沒有載完，請重新整理一次", none: "這個瀏覽器打不開立體畫面，請換 Chrome、Edge 或 Safari 再試" }, flat = s => s.replaceAll("|", "，");
const row = (en, ...zh) => `<div><dt lang="en">${en}</dt>${zh.filter(Boolean).map(t => `<dd>${flat(t)}</dd>`).join("")}</div>`, part = (en, zh, body = "") => `<section><h2 class="v4-head" lang="en"><em>${en[0]}</em> ${en.slice(1).join(" ")}</h2>${zh ? `<p class="v4-lead">${zh}</p>` : ""}${body}</section>`;

export function plain(why, box = document.getElementById("loader")) {
  if (!box) box = document.body.appendChild(Object.assign(document.createElement("div"), { id: "loader" })); if (!box.isConnected) document.body.append(box);
  box.className = "is-tc"; box.style.cssText = "z-index:70;opacity:1"; for (const n of [document.getElementById("ui"), document.getElementById("story"), document.getElementById("end")]) if (n) n.inert = true;
  const tale = TITLES.filter(t => t.zh), map = tale.pop();
  box.innerHTML = `<div class="cm-miss" data-scroll tabindex="0"><span class="cm-miss-logo">${LOGO}</span><p class="v4-lead" role="alert">${MISS[why] || why || MISS.part}</p><p class="cm-miss-go">${why === "none" ? "" : `<button type="button" class="v4-pill v4-glass">重新整理</button>`}<a class="v4-pill v4-glass is-go" href="${LATEST.href}">${LATEST.go}${svg("go")}</a></p>
  ${tale.map(t => part(t.en, t.zh)).join("")}
  ${part(map.en, map.zh, `<dl>${CARDS.map(c => row(c.en.join(" "), c.name, c.zh)).join("")}</dl>`)}
  ${part(INTRO.en, INTRO.s, `<p class="v4-body">${INTRO.b}</p><dl>${REASONS.map(r => row(r.t, r.s, r.b)).join("")}</dl>`)}
  ${part(LATEST.en, LATEST.s, `<p class="v4-body">${LATEST.b}</p>`)}
  ${part(GLOBE.en, GLOBE.s, `<p class="v4-body">${GLOBE.b}</p>`)}
  ${part(PRIN.en, PRIN.s, `<dl>${[...ONE, ...TWO].map(([, en, zh, p]) => row(en, zh, p)).join("")}</dl>`)}
  <p class="v4-body" lang="en">+886 2 0000 0000 · Taipei, Taiwan<br>©2026 FINNOVATION</p></div>`;
  const text = box.querySelector(".cm-miss"); text.style.outline = "none"; text.focus({ preventScroll: true });   /* 一打開就能用鍵盤往下捲 */
  box.querySelector("button")?.addEventListener("click", () => location.reload());
}
