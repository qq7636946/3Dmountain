/* The later half: WHY sea … footer. The homepage's own modules do the work (why-sea.js mounts the world); this file
   gives them the few things they used to get from the canyon page, loads them one by one, and feeds wheel, keys and rail. */
import { CONFIG, FLAGS, VARS, SILK } from "./later/config.js";
import { SCRIPTS, SHEETS, MODULES } from "./later/list.js";
const html = document.documentElement, body = document.body, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), here = u => new URL(u, import.meta.url).href;
let H = null, DIVE = null;
const world = () => window.__FLOW2_NEXT__?.world, leg = () => world()?.riseEnd?.leg || world()?.leg || "sea", news = () => window.__NEWS_EARTH__, mark = n => { performance.mark?.("v3-" + n); (H.marks ||= {})[n] = Math.round(performance.now()); };
/* small pieces go in between two frames. The one heavy step (making the world: about .7 s of work) waits until nobody has scrolled for a while,
   or until the front's still picture covers everything; it never falls into the ride */
const idle = () => new Promise(r => (window.requestIdleCallback || (f => setTimeout(f, 40)))(r, { timeout: 700 }));
const quiet = async (ms = 650) => { while (!(H.still && H.front.edge?.covered) && performance.now() - H.input < ms) await H.wait(100); await idle(); };

export async function start(hand, dive) {
  H = hand; DIVE = dive; mark("start");
  /* 1. what the canyon page used to provide */
  for (const k in VARS) html.style.setProperty(k, VARS[k]);
  for (const k in FLAGS) if (!html.hasAttribute(k)) html.setAttribute(k, FLAGS[k]);
  if (innerWidth < 761) html.removeAttribute("data-why-road");
  body.classList.add("has-finnovation-ui", "is-ready"); body.style.setProperty("--sea-out", "0"); body.style.setProperty("--sea-labels", "0");
  const journey = { get lastInput() { return H.input; }, progress: 0, target: 0, max: 1e6, velocity: 0 };
  window.__MONTIS_STUDY__ = { CONFIG, journey, journeyUI: { get menuOpen() { return !!document.querySelector(".cm-menu.is-open"); } } };
  window.__SILK__ = { ...SILK }; window.__GL_RENDERERS__ ||= new Map();
  window.__RISE_NAV__ = { state: { get busy() { return H.busy; } }, names: ["核心價值", "投資策略", "為何選擇我們", "最新消息", "全球布局"], section: () => H.stage === "in" ? Math.floor(where()[0]) : 0, go: i => { H.jump(({ 0: "core", 1: "strategy", view: "strategy", 2: "why", 3: "news", 4: "global", contact: "contact" })[i] || "why"); return true; } };
  window.__FLOW2_AFTER__ = { state: { get stage() { return H.stage; } }, active: () => H.stage !== "off", set: v => { v ? H.jump("why") : H.back(); }, reset: () => H.back() };
  /* the homepage's head hook: the road of cards hears the wheel first */
  addEventListener("wheel", e => { if (H.busy && H.stage !== "off") { e.preventDefault(); e.stopImmediatePropagation(); return; } const f = window.__WHY_ROAD_WHEEL__; if (H.on && f && innerWidth >= 761) f(e); }, { capture: true, passive: false });
  /* 2. styles, without holding up a frame */
  await idle(); await new Promise(r => { const l = document.createElement("link"); l.rel = "stylesheet"; l.media = "print"; l.href = here("./later/later.css"); l.dataset.i15Layout = ""; l.onload = l.onerror = r; document.querySelector('link[href*="page.css"]').before(l); H.css = l; });
  for (const f of SHEETS) await new Promise(r => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = f; l.onload = l.onerror = r; document.querySelector('link[href*="page.css"]').before(l); });
  await idle(); H.css.media = "all"; mark("css");
  const tpl = document.getElementById("later-part"); if (tpl) { await idle(); document.getElementById("ui").before(tpl.content); tpl.remove(); mark("markup"); }
  /* the Chinese letters of the later part: asked for now, so no word changes its shape on stage */
  { const text = [...new Set(document.getElementById("fiWorld").textContent + "最新消息分享公司動態、產業觀察與公益實踐，持續了解恒灝的思考與行動。查看立足台灣放眼全球")].filter(c => c > "⺀").join(""); for (const w of [400, 500, 600]) document.fonts.load(w + ' 16px "Noto Sans TC"', text).catch(() => {}); }
  /* 3. the modules, one at a time */
  for (const src of SCRIPTS) { await idle(); await new Promise(r => { const s = document.createElement("script"); s.src = src; s.async = false; s.onload = r; s.onerror = () => { console.error("not loaded:", src); r(); }; document.head.append(s); }); }
  await idle(); import(new URL("../versions/rise-smooth-20261215/prototypes/rise/cursor-all.js?v=5-h12", import.meta.url).href).catch(e => console.warn("cursor", e)); mark("scripts");
  /* 4. the world: made, then drawn once out of sight (why-sea.js does both) */
  for (const src of MODULES) { const l = document.createElement("link"); l.rel = "modulepreload"; l.href = src; document.head.append(l); }
  await quiet(); const N = window.__FLOW2_NEXT__; if (!N) throw new Error("why-sea.js did not start"); await N.load(); mark("world");
  feed(); fingers(); rail(); H.later = { place, leave };
  await H.until(() => N.state.prewarmMs != null || H.front.S.p > .93 && N.state.ready, 40000); mark("ready"); H.ready = true;
  html.dataset.v3 = "ready";
}

/* ---------- wheel and keys while the later half has the stage ---------- */
let refused = 0;
function push(px) { const N = window.__FLOW2_NEXT__, W = world(); if (!N || !W) return; if (N.take(px) === false && leg() === "sea") { const now = performance.now(); if (now - refused > 900) refused = now; H.back(); } }
function feed() {
  addEventListener("wheel", e => { if (!H.on) return; if (e.ctrlKey || e.target.closest?.("[data-scroll]")) return; e.preventDefault(); if (H.busy || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; push(clamp(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1), -400, 400)); }, { passive: false });
  addEventListener("keydown", e => { if (!H.on || H.busy || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input,textarea,select,[data-scroll]") || e.key === " " && e.target.closest?.("button,a")) return; const page = Math.max(720, innerHeight * .85), k = { ArrowDown: .15, ArrowUp: -.15, PageDown: .85, PageUp: -.85, " ": e.shiftKey ? -.85 : .85 }[e.key]; if (k) { e.preventDefault(); push(k * page); } else if (e.key === "Home") { e.preventDefault(); H.jump("core"); } else if (e.key === "End") { e.preventDefault(); H.jump("contact"); } });
}

/* ---------- fingers: the world moves by itself; here: one swipe = one card on phones (as on the homepage), and pulling down at the first card closes the water ---------- */
function fingers() {
  let from = null, late = 0; const opt = { capture: true, passive: true }, near = (K, y) => K.reduce((b, v, i) => Math.abs(v - y) < Math.abs(K[b] - y) ? i : b, 0);
  const sea = () => { const w = world(); return w?.open && leg() === "sea" && H.on && !H.busy ? w : null; }, cards = w => innerWidth < 761 && w.seaStops?.length > 1 ? w.seaStops : null;
  addEventListener("touchstart", e => { clearTimeout(late); const w = sea(), t = e.touches[0], K = w && cards(w); from = w && e.touches.length === 1 ? { y: w.yt, top: w.yt <= w.seaMin + 2, k: K ? near(K, w.yt) : 0, px: t.clientX, py: t.clientY } : null; }, opt);
  addEventListener("touchmove", e => { const f = from, t = e.touches[0]; if (!f || !t) return; if (f.top && t.clientY - f.py > 46 && t.clientY - f.py > Math.abs(t.clientX - f.px) && !window.__WHY_ROAD__?.newsOn) { from = null; H.back(); return; } setTimeout(() => { const w = from && sea(), K = w && cards(w); if (!K) return; const gap = (K[K.length - 1] - K[0]) / (K.length - 1), d = w.yt - from.y; if (Math.abs(d) > gap) w.scrollTo(from.y + Math.sign(d) * gap); }, 0); }, opt);
  const end = e => { const f = from, t = e.changedTouches?.[0]; from = null; if (!f || !t) return; const dx = t.clientX - f.px, dy = t.clientY - f.py; late = setTimeout(() => { const w = sea(), K = w && cards(w); if (!K) return; const n = K.length - 1, gap = (K[n] - K[0]) / n, d = w.yt - f.y, side = Math.abs(dx) > 36 && Math.abs(dx) > 1.4 * Math.abs(dy), step = side ? -Math.sign(dx) : Math.abs(d) < gap * .1 ? 0 : Math.sign(d), to = K[clamp(f.k + step, 0, n)]; if (Math.abs(to - w.yt) > .5) w.scrollTo(to); }, 40); };
  addEventListener("touchend", end, opt); addEventListener("touchcancel", end, opt);
}

/* ---------- straight to a part (behind a cover) ---------- */
async function place(part) {
  const W = world(), E = window.__RISE_END__, NE = news(), RD = window.__WHY_ROAD__, sky = () => leg() === "sky";
  if (NE && part !== "news") NE.leave?.(true);
  if (part === "sea" || part === "news") { if (sky()) { E.jump("sea"); await H.until(() => !sky(), 4000); } if (part === "sea") { RD?.news?.(0, true); W.jump(W.targetOf("responsibility"), "sea"); await H.wait(260); } else if (NE) await NE.show(); }
  else { E.jump(part); await H.until(() => E.state?.part === part, 5000); await H.wait(300); }
}
function leave() { const NE = news(), E = window.__RISE_END__; NE?.leave?.(true); if (leg() === "sky") E.jump("sea"); else { window.__WHY_ROAD__?.news?.(0, true); const W = world(); W.jump(W.targetOf("responsibility"), "sea"); } }

/* ---------- the left rail: which chapter, how far, and its small picture ---------- */
function where() {
  const W = world(), NE = news(), s = NE?.section?.(); if (!W) return [2, .42];
  if (leg() === "sky") { const q = clamp(W.riseEnd?.state?.progress || 0); return [4, .74 + .26 * q]; }
  if (s === 4) return [4, .74]; if (s === 3 || window.__WHY_ROAD__?.newsOn) { const P = clamp((NE?.state?.P ?? 2) / 3); return [3 + .3 * P, .6 + .1 * P]; }
  const y = clamp((W.y - W.seaMin) / Math.max(1, W.seaMax - W.seaMin)); return [2 + .8 * y, .42 + .18 * y];
}
function rail() {
  const ui = H.front.ui, canvas = document.querySelector("#fiWorld .fiw-canvas"); let raf = 0, at = 0, idle = 0, was = "", due = false, hooked = false;
  /* the small picture is copied in the same turn in which the world has drawn; later the canvas is already empty */
  const hook = () => { const r = window.__GL_RENDERERS__?.get("fiw"); if (!r || hooked) return; hooked = true; const render = r.render; r.render = function (s, c) { const out = render.call(this, s, c); if (due && this.getRenderTarget() === null) { due = false; queueMicrotask(() => ui.snap(canvas)); } return out; }; };
  /* the footer has the whole width, as on the homepage: rail and sound button step aside */
  const foot = () => { const W = world(), on = leg() === "sky" && (W?.riseEnd?.state?.part === "contact" || (W?.riseEnd?.state?.progress || 0) > .9); if (on !== foot.on) { foot.on = on; html.toggleAttribute("data-v3-foot", on); } };
  const tick = t => { raf = 0; if (H.stage !== "in") { foot.on = false; html.removeAttribute("data-v3-foot"); return; } raf = requestAnimationFrame(tick); hook(); const [k, q] = where(), key = k.toFixed(3) + q.toFixed(3); ui.setLater(k, q); foot(); idle = key === was ? idle + 1 : 0; was = key; if (t - at > (ui.thumbs ? 125 : idle > 60 ? 1000 : 250)) { at = t; due = true; } };
  H.listen(stage => { if (stage === "in" && !raf) raf = requestAnimationFrame(tick); });
}
