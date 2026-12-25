/* The hand-over between the two halves of the page (front = canyon and rivers, later = WHY sea … footer).
   html[data-flow2-after]: off → opening → in → closing → off. The later part's own modules read exactly this.
     off      the front runs, the later world is closed (no frames, no timers of its own)
     opening  the round water opening, drawn live by the world's canvas (__EARTH_STAGE__.setHole through why-sea.js)
     in       the later part has the stage; the front asks for no frame at all
     closing  scrolled up at the first WHY stop: the opening closes again onto the coast */
const html = document.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const T = { t0: .12, t1: .87, rate: 1 / 950, at: .945 };              /* t0/t1: the homepage's own opening clock; rate: never faster than this per ms; at: where the front starts to get the sea ready */
const next = () => new Promise(r => requestAnimationFrame(r)), wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 6000) => { const end = performance.now() + ms; while (performance.now() < end) { try { if (f()) return true; } catch { } await wait(40); } return false; };
export const DIVE = window.__FLOW2_LAKE_DIVE__ = {
  state: { t: 0, warm: {} }, reduced: false, tune: { ...T, drop: 1, h12: true, bead: .05, dropP: 1.62, dropF: .0025, dropFK: 0, dropRK: .3, time: 1.38, closeTime: 1.08, featherMax: .2, miEnd: 14 },
  curve(t, aspect) { t = clamp(t); const a = Math.max(aspect || 2, 1 / (aspect || 2)), cov = .5 * Math.hypot(1, a) + .36, u = clamp((t - T.t0) / (T.t1 - T.t0)), k = clamp(u / .08); return { t, R: t < T.t0 ? 0 : t >= T.t1 ? cov * 1.15 : .05 * k * k * (3 - 2 * k) + (cov - .05) * u, F: .0025, drop: true, mo: 1, mi: 1, K: 1 }; },
  warm() {}, render() {}, set() {}, free() {}
};
const heard = new Set(), H = {
  stage: "off", on: false, h: 0, ready: false, busy: false, still: false, asleep: false, stale: false, input: 0, front: null, log: [],
  over(edge) { return !!edge?.covered || this.stage !== "off" && this.h >= 1; },                                /* the sea covers the whole picture: the front may change what is underneath */
  listen(f) { heard.add(f); return () => heard.delete(f); },
  set(stage) { if (stage === this.stage) return; const was = this.stage; this.stage = stage; this.on = stage === "in"; html.dataset.flow2After = stage; this.log.push([Math.round(performance.now()), stage]); if (this.log.length > 60) this.log.shift(); for (const f of heard) try { f(stage, was); } catch (e) { console.error(e); } }
};
window.__V3__ = H; html.dataset.flow2After = "off";
let last = 0;

/* the front calls this on every one of its frames. t: 0 only the land … 1 only the sea; p: where the front is */
H.step = (t, edge, p) => {
  if (H.busy) return; const now = performance.now(), dt = Math.min(34, now - last || 16); last = now;
  if (!H.ready || H.still) {                                                                                    /* not loaded yet: the front's own water edge with its picture covers; the live sea comes up behind it */
    edge?.leave(t); H.still = t > 0 || !!edge?.active; if (H.ready && H.still && t >= 1 && edge?.covered) swap(edge); return;
  }
  if (H.stage === "off" && !t && p < T.at) return;
  const d = t - H.h, m = dt * T.rate; H.h = Math.abs(d) <= m ? t : H.h + Math.sign(d) * m;
  DIVE.state.t = H.h >= 1 ? 1 : H.h > 0 ? T.t0 + (T.t1 - T.t0) * H.h : H.stage === "closing" ? 0 : T.t0 * .5;
  if (H.stage === "off") H.set("opening");
  else if (H.h >= 1 && t >= 1 && (H.stage === "opening" || H.front.S.target >= .998)) H.set("in");
  else if (!H.h && !t && p < T.at) { DIVE.state.t = 0; H.set("off"); }
};
async function swap(edge) { if (H.busy) return; H.busy = true; await enter(); await uncover(edge); H.still = false; H.busy = false; }
/* the later half takes the stage behind a cover */
async function enter() { H.h = 1; DIVE.state.t = 1; if (H.stage === "off") { H.set("opening"); await next(); await next(); } H.set("in"); await wait(120); }
/* scrolled up at the first WHY stop */
H.back = () => { const F = H.front; if (H.stage !== "in" || H.busy || !F) return false; H.h = 1; DIVE.state.t = 1; last = performance.now(); F.S.p = 1; F.S.target = .945; F.S.vp = 0; H.set("closing"); F.wake(); return true; };

/* ---------- covers for the far jumps: the front's own water edge ---------- */
async function cover(edge) { if (!edge) return; edge.prepare(true); edge.center(innerWidth / 2, innerHeight / 2); const end = performance.now() + 5000; while (performance.now() < end && !edge.covered) { edge.leave(1); await next(); } }
async function uncover(edge) { if (!edge) return; const end = performance.now() + 3000; do { edge.leave(0); await next(); } while (performance.now() < end && edge.active); edge.prepare(false); }

/* the words of the place we leave fade while the water closes (a few frames at p 1 bring the front's own bookkeeping in line) */
const wordsOff = () => document.querySelectorAll(".cm-title.is-on, .cm-mark.is-on, .cm-hint.is-on").forEach(e => e.classList.remove("is-on"));

/* ---------- one address book for rail, header, menu and footer ---------- */
const LATER = { why: "sea", news: "news", global: "global", principles: "principles", contact: "contact", sea: "sea" }, FRONT = { core: -1, strategy: .55 };
let queue = null;
H.jump = async id => {
  const F = H.front; if (!F) return; if (H.busy) { queue = id; return; }
  const part = LATER[id];
  if (!part) {
    const to = () => F.goTo(id in FRONT ? FRONT[id] : F.chapter(id)?.at ?? 0);
    if (H.stage !== "in") { if (H.stage === "off" || H.h < 1) return to(); }
    H.busy = true; await cover(F.edge); H.later?.leave(); H.h = 0; DIVE.state.t = 0; H.set("off"); F.S.p = F.S.target = 1; F.S.vp = 0; F.wake(); await next(); to(); for (let i = 0; i < 8; i++) await next(); await until(() => F.under ? !F.under.moving || FRONT[id] === -1 : true, 1500); await uncover(F.edge); H.busy = false;
  } else if (part === "sea" && H.stage !== "in") F.goTo(1);                                                     /* the live opening, over the place where the camera is */
  else {
    H.busy = true; if (H.stage !== "in") wordsOff(); await cover(F.edge); if (!H.ready) await until(() => H.ready, 30000); if (H.stage !== "in") { F.S.p = F.S.target = 1; F.S.vp = 0; for (let i = 0; i < 4; i++) await next(); await enter(); } try { await H.later?.place(part); } catch (e) { console.warn("jump", part, e); } await wait(180); await uncover(F.edge); H.busy = false;
  }
  H.landed?.(id); if (queue) { const q = queue; queue = null; H.jump(q); }
};
/* the front is ready: hand its handles over, then load the later half in small pieces while nobody scrolls */
H.meet = F => { H.front = F; const go = () => import("./later.js").then(m => m.start(H, DIVE)).catch(e => { H.error = String(e?.message || e); console.error("later part:", e); }); (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => setTimeout(go, 400), { timeout: 3000 }); };
document.addEventListener("click", e => { const a = e.target.closest?.("[data-v3]"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || !H.front) return; e.preventDefault(); H.jump(a.dataset.v3); }, true);
for (const k of ["wheel", "touchstart", "touchmove", "keydown"]) addEventListener(k, () => { H.input = performance.now(); }, { passive: true, capture: true });
export const hand = H; H.until = until; H.wait = wait; H.next = next;
