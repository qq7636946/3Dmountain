/* 調整面板（2026-12-26）：給客戶調光用，訪客看不到。按 P 或網址加 ?panel=1 才載。
   直接改 core/light.js 的 U，整個場景一起變；「複製數值」給的那一段貼回來，就能寫成預設。 */
import { svg } from "./data.js";
import { DIALS, LOOKS } from "./lighting-8.js";
import { U } from "../core/light.js";

const CSS = `.cm-panel { position: absolute !important; z-index: 34; right: var(--edge); top: calc(var(--top) + 64px); width: 316px; padding: 22px; pointer-events: auto; display: grid; gap: 20px; opacity: 0; visibility: hidden; transition: opacity .25s linear, visibility 0s linear .25s; }
.cm-panel.is-on { opacity: 1; visibility: visible; transition: opacity .4s var(--soft), visibility 0s; }
.cm-panel header, .cm-panel footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; } .cm-panel header span { font-weight: 500; font-size: 15px; letter-spacing: .1em; } .cm-panel .cm-key { width: 36px; height: 36px; }
.cm-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; } .cm-chip { height: 36px; padding: 0 14px; border-radius: 18px; font-weight: 500; font-size: 13px; letter-spacing: .06em; background: rgb(255 255 255 / .06); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .3); transition: background-color .3s, box-shadow .3s; } .cm-panel footer .cm-chip { flex: 1; }
.cm-chip[aria-pressed="true"] { background: rgb(255 255 255 / .2); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .7); } @media (hover: hover) { .cm-chip:hover { box-shadow: inset 0 0 0 1px rgb(255 255 255 / .7); } }
.cm-dial-row { display: grid; grid-template-columns: 72px 1fr 40px; align-items: center; gap: 12px; height: 36px; font-size: 13px; letter-spacing: .05em; } .cm-dial-row output { text-align: right; }
.cm-panel input { -webkit-appearance: none; appearance: none; width: 100%; height: 24px; margin: 0; background: linear-gradient(90deg, var(--acc) var(--f, 50%), rgb(255 255 255 / .28) 0) center / 100% 2px no-repeat; cursor: pointer; } .cm-panel input::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%; background: #fff; } .cm-panel input::-moz-range-thumb { width: 14px; height: 14px; border: 0; border-radius: 50%; background: #fff; }
@media (max-width: 760px) { .cm-panel { left: 12px; right: 12px; width: auto; } }`;

export function createPanel(app, ui) {
  const first = Object.fromEntries(DIALS.map(([k]) => [k, U[k].value])), wrap = document.createElement("section"); let look = "base", open = false;
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS })); wrap.className = "cm-panel v4-pane is-tc"; wrap.setAttribute("aria-label", "調整面板");
  wrap.innerHTML = `<header><span>調整</span><button type="button" class="cm-key" data-shut aria-label="關閉調整面板">${svg("close")}</button></header>
  <div class="cm-seg" role="group" aria-label="外觀">${LOOKS.map(l => `<button type="button" class="cm-chip" data-look="${l.id}">${l.name}</button>`).join("")}</div>
  <div>${DIALS.map(([k, zh, a, b]) => `<label class="cm-dial-row"><span>${zh}</span><input type="range" data-key="${k}" min="${a}" max="${b}" step=".01"><output class="v4-num"></output></label>`).join("")}</div>
  <footer><button type="button" class="cm-chip" data-copy>複製數值</button><button type="button" class="cm-chip" data-reset>還原</button></footer>`;
  ui.append(wrap); const inputs = [...wrap.querySelectorAll("input")];
  const show = () => { for (const n of inputs) { const v = U[n.dataset.key].value; n.value = v; n.style.setProperty("--f", ((v - n.min) / (n.max - n.min) * 100).toFixed(1) + "%"); n.nextElementSibling.textContent = (+v).toFixed(2); } for (const b of wrap.querySelectorAll("[data-look]")) b.setAttribute("aria-pressed", b.dataset.look === look); };
  const wear = id => { look = id; const v = LOOKS.find(l => l.id === id).v || first; for (const [k] of DIALS) U[k].value = v[k] ?? first[k]; show(); };
  for (const n of inputs) n.addEventListener("input", () => { U[n.dataset.key].value = +n.value; show(); });
  wrap.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return; if ("shut" in b.dataset) return toggle(false); if (b.dataset.look) return wear(b.dataset.look); if ("reset" in b.dataset) return wear("base");
    let ok = false; const text = JSON.stringify({ look, values: Object.fromEntries(DIALS.map(([k]) => [k, +(+U[k].value).toFixed(2)])) }); try { await navigator.clipboard.writeText(text); ok = true; } catch { const t = Object.assign(document.createElement("textarea"), { value: text }); t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select(); try { ok = document.execCommand("copy"); } catch { } t.remove(); }
    b.textContent = ok ? "已複製" : "無法複製"; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = "複製數值"; }, 1600);
  });
  for (const k of ["wheel", "touchstart", "touchmove", "pointerdown", "keydown"]) wrap.addEventListener(k, e => { if (k !== "keydown" || e.key !== "Escape") e.stopPropagation(); }, { passive: true });   /* 在面板裡拖拉、滾動，不推動旅程 */
  function toggle(v = !open) { open = !!v; wrap.classList.toggle("is-on", open); if (open) show(); }
  return { toggle, get isOpen() { return open; } };
}
