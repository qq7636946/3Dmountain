/* Phones (12-22): the first act as sharp pictures with its words. Under water (round glass LOGO in 3D, phone-logo.js) -> three canyon pictures,
   one per line -> the view from above -> the four strategies -> the sea (why-sea.js opens its round window over the last picture).
   The page's own clocks stay in charge: rise.js moves the way out of the water (S.p), the journey says which chapter it is, phone-view-pic.js skips
   the stretch between canyon and view. Here that becomes ONE scene number; critically damped springs turn it into opacity and transform, so a turn in
   mid-way never jumps and no picture ever rests half-way between two. The words are the page's own chapter copy, set here and shown only over
   their own picture. Nothing but opacity and transform moves. ?phonePics=0 = as before. */
(() => {
  "use strict";
  const html = document.documentElement; if (!html.hasAttribute("data-phone-pics-on")) return;
  const Q = new URLSearchParams(location.search), num = (k, d) => { const v = parseFloat(Q.get(k)); return Number.isFinite(v) ? v : d; };
  const DIR = "images/phone-scenes/", V = "?v=p1", at = f => new URL(f, document.baseURI).href, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const T = {
    cut: [.47, .8], zoom: 1.15, climb: .1, from: 4.87,           // out of the water: where the surface breaks (share of rise.js's way), how much the water grows and sinks
    ride: num("ppRide", 5.6), fade: [.1, .62, .28], push: num("ppPush", .34),   // one picture to the next: spring (1/s), the part of it that dissolves (+ its shift on the way back, so both ways take the same time), how far the old picture comes towards you
    near: 1.055, back: .045, lift: .13,                          // a picture at rest, how much smaller it is when it first shows, how far canyon and land move up while the camera tilts down
    frame: num("ppFrame", 4.6), dolly: num("ppDolly", .08), coast: .024    // the view's framing (1/s), zoom that follows the finger, the long soft end of every move
  };
  /* a = shape of the picture, eye = the point the ride goes to (share of the picture), keep = [height in the picture, its place on the screen]: upright, and on a phone held sideways */
  const DATA = {
    water: { a: 1170 / 2536, eye: [.4, .07], keep: [.5, .5], side: [.46, .5] },
    gate: { a: 1170 / 2536, eye: [.4, .585], keep: [.52, .45], side: [.585, .8] },
    cliff: { a: 1170 / 2536, eye: [.38, .575], keep: [.52, .45], side: [.57, .8] },
    river: { a: 1170 / 2536, eye: [.36, .6], keep: [.54, .45], side: [.6, .82] },
    land: { a: 1170 / 2583, eye: [.5, .4648], keep: [.4648, .44], side: [.4648, .5] }       // eye = the middle of the glowing mark
  };
  const SCENE = { knowledge: 0, innovation: 0, convergence: 1, value: 2, perspective: 3, strategies: 4, ai: 4, public: 4, private: 4, derivatives: 4 }, NAMES = ["gate", "cliff", "river", "land", "land"];
  const S = { k: 0, p: T.from, scene: 0, go: 0, dive: 0, logo: "waiting", total: 400, on: true, frames: 0, words: "" };
  const api = window.__PHONE_PICS__ = { state: S, tune: T, logo: null };
  const clamp01 = t => Math.min(1, Math.max(0, t)), sm = t => { t = clamp01(t); return t * t * (3 - 2 * t); }, span = (r, x) => sm((x - r[0]) / (r[1] - r[0])), out3 = t => 1 - Math.pow(1 - clamp01(t), 3);

  /* ---------- pictures ---------- */
  const css = document.createElement("style"); css.id = "phone-pics-css";
  const GROUND = "8,24,46", HARD = ":root" + ":not(#pp-x)".repeat(24) + "[data-phone-pics-on]";   // heavier than the page's own chains of :not(#id)
  css.textContent = `#pp{position:fixed;left:0;right:0;top:0;height:100vh;height:100lvh;z-index:1;overflow:hidden;pointer-events:none;contain:strict;background:#143456 url(data:image/webp;base64,UklGRoAAAABXRUJQVlA4IHQAAABQBACdASoQACMAPu1irU2ppaSiKqwBMB2JYwCsABYIx2wTXYfj/fvx0+NAAP7e8ieT5NnnGjDauiZ/PBX8kbLyi8tfFyG6wQZWUU+ZVe5aKQ3leuy8vskdwNMirSpgIoCRqBkXRSqI638OkkBSF1jlugAAAA==) 50% 50%/cover no-repeat}
#pp.is-off{display:none}#pp.is-land{background:rgb(${GROUND})}
#pp>img{position:absolute;max-width:none;display:none;will-change:transform,opacity;backface-visibility:hidden}
#pp>i{position:absolute;left:0;right:0;pointer-events:none;will-change:opacity}
#pp>.pp-top{top:0;height:26%;background:linear-gradient(to bottom,rgba(${GROUND},.56),rgba(${GROUND},.44) 22%,rgba(${GROUND},.25) 48%,rgba(${GROUND},.09) 74%,rgba(${GROUND},0))}
#pp>.pp-low{bottom:0;height:56%;background:linear-gradient(to top,rgba(${GROUND},.86),rgba(${GROUND},.7) 22%,rgba(${GROUND},.47) 43%,rgba(${GROUND},.23) 64%,rgba(${GROUND},.07) 84%,rgba(${GROUND},0))}
#pp>.pp-deep{bottom:0;height:70%;opacity:0;background:linear-gradient(to top,rgb(${GROUND}) 13%,rgba(${GROUND},.93) 25%,rgba(${GROUND},.78) 40%,rgba(${GROUND},.53) 56%,rgba(${GROUND},.27) 71%,rgba(${GROUND},.09) 86%,rgba(${GROUND},0))}
html[data-phone-pics-on] #xs-gl{opacity:0!important}
/* what the pictures replace: the page's own scrims and blend layers, and the old bottom rail that looked out under the pill on short phones (the white box) */
html[data-phone-pics-on]:not([data-flow2-after=in]) :is(.wash,#flow2-canyon-atlas){display:none!important}
html[data-phone-pics-on][data-alpine-ui]:not([data-render-mode=text]) body.is-ready .finnovation-ui .fi-veil{background:none!important}
${HARD} .finnovation-ui>.fi-rail{visibility:hidden!important;opacity:0!important;pointer-events:none!important}
/* the page's own setting of the same words: still there for screen readers, not drawn */
html[data-pp-words] .finnovation-ui>main.fi-copy>:is(#chapter-innovation,#chapter-convergence,#chapter-value,#chapter-perspective,#chapter-strategies),html[data-pp-words=all] #xs-ui #xs-sea .xs-sea-b{opacity:0!important}
#pp-words{position:fixed;inset:0;z-index:7;overflow:hidden;pointer-events:none;contain:strict;text-align:center;color:#eef5f9;--t:clamp(27px,min(9.2vw,6.2vh),58px);--z:clamp(15px,min(4.4vw,3vh),20px);--x:24px;--b:104px;--fit:1;--gap:clamp(11px,1.7vh,18px)}
#pp-words .w{position:absolute;left:var(--x);right:var(--x);bottom:var(--b);visibility:hidden;transition:visibility 0s linear .42s}
#pp-words .w.on{visibility:visible;transition-delay:0s}
#pp-words .a{display:block;opacity:0;transform:translate3d(0,var(--dy,14px),0);transition:opacity .24s linear,transform .42s cubic-bezier(.4,0,.6,1)}
#pp-words .w.on .a{opacity:1;transform:none;transition:opacity .55s cubic-bezier(.3,.3,.4,1) calc(var(--i)*65ms),transform 1s cubic-bezier(.16,1,.3,1) calc(var(--i)*65ms)}
#pp-words .set,#pp-words .set *{transition:none!important}
#pp-words .t{font:300 calc(var(--t)*var(--fit))/1.07 "DM Sans","Noto Sans TC",sans-serif;letter-spacing:.022em;text-transform:uppercase;white-space:nowrap;text-shadow:0 0 22px rgba(${GROUND},.5)}
#pp-words .t>:first-child{color:#9fdcec}
#pp-words .z{margin-top:var(--gap);font:500 var(--z)/1.62 "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;letter-spacing:.045em;text-wrap:balance;color:rgba(238,245,250,.94);text-shadow:0 0 14px rgba(${GROUND},.6)}
/* the view from above: title over one line of text, then over the four strategies */
#pp-words .v>*{position:absolute;left:0;right:0;bottom:0}
#pp-words .v>.t{transform:translate3d(0,calc(-1*var(--up,80px)),0);transition:transform .95s cubic-bezier(.3,.75,.15,1)}
#pp-words .v:not(.four) .g .a,#pp-words .v.four .z{opacity:0;transform:translate3d(0,var(--dy,14px),0);transition:opacity .22s linear,transform .42s cubic-bezier(.4,0,.6,1);transition-delay:0s}
#pp-words .g{display:grid;grid-template-columns:1fr 1fr;width:100%;max-width:520px;margin-inline:auto}
#pp-words .g>.c{padding:14px 0 15px;transition-delay:calc(.16s + var(--i)*70ms)!important}
#pp-words .g>.c:nth-child(n+3){padding:15px 0 2px}
#pp-words .v:not(.four) .g>.c,#pp-words .v:not(.on) .g>.c{transition-delay:0s!important}
#pp-words .g small{display:block;font:400 clamp(9px,2.62vw,11.5px)/1.3 var(--ru-mono,ui-monospace,Consolas,monospace);letter-spacing:.085em;white-space:nowrap;color:#9fdcec}
#pp-words .g b{display:block;margin-top:5px;font:500 clamp(16px,4.35vw,19px)/1.42 "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;letter-spacing:.05em;white-space:nowrap;text-shadow:0 0 14px rgba(${GROUND},.6)}
#pp-words .g>i{position:absolute;opacity:0;transition:opacity .22s linear,transform .3s linear}
#pp-words .g>.h{left:0;right:0;top:calc(50% + 6px);height:1px;transform:scaleX(.2);background:linear-gradient(90deg,rgba(190,222,240,0),rgba(190,222,240,.42) 22%,rgba(190,222,240,.42) 78%,rgba(190,222,240,0))}
#pp-words .g>.s{top:8px;bottom:-4px;left:50%;width:1px;transform:scaleY(.2);background:linear-gradient(180deg,rgba(190,222,240,0),rgba(190,222,240,.42) 26%,rgba(190,222,240,.42) 74%,rgba(190,222,240,0))}
#pp-words .v.on.four .g>i{opacity:1;transform:none;transition:opacity .5s linear .12s,transform 1.1s cubic-bezier(.16,1,.3,1) .12s}
@media (min-width:761px){#pp-words{--b:clamp(48px,7.4vh,92px)}#pp-words .g{max-width:560px}}
@media (orientation:landscape) and (max-height:560px){#pp-words{--t:clamp(24px,7.6vh,34px);--z:15px;text-align:left}#pp-words .w{left:max(30px,env(safe-area-inset-left,0px));right:auto;width:min(44vw,400px);bottom:42px}#pp-words .g{margin-inline:0}#pp-words .g>.s{display:none}#pp>.pp-low{height:100%;background:linear-gradient(to top right,rgba(${GROUND},.86),rgba(${GROUND},.62) 24%,rgba(${GROUND},.22) 46%,rgba(${GROUND},0) 64%)}#pp>.pp-deep{height:100%;background:linear-gradient(to top right,rgba(${GROUND},.97),rgba(${GROUND},.86) 28%,rgba(${GROUND},.42) 50%,rgba(${GROUND},0) 70%)}}
@media (prefers-reduced-motion:reduce){#pp-words .a,#pp-words .v>.t,#pp-words .g>i{transform:none!important;transition:opacity .3s linear!important}#pp-words .v>.t{transform:translate3d(0,calc(-1*var(--up,80px)),0)!important}}`;
  document.head.append(css);
  const root = document.createElement("div"); root.id = "pp"; root.setAttribute("aria-hidden", "true");
  const PIC = {};
  for (const name of ["land", "river", "cliff", "gate", "water"]) {
    const img = new Image; img.alt = ""; img.decoding = "async"; img.draggable = false; img.fetchPriority = name === "water" ? "high" : name === "gate" ? "auto" : "low";
    PIC[name] = { name, img, ...DATA[name], shown: false, o: "", tr: "", asked: false, bad: false, box: [0, 0, 1, 1] }; root.append(img);
  }
  const bar = c => { const i = document.createElement("i"); i.className = c; root.append(i); return i; }, low = bar("pp-low"), deep = bar("pp-deep"), top = bar("pp-top");
  /* loaded and decoded, or known to be missing (then the layer's blue stays, never a broken picture) */
  const ensure = P => {
    if (!P.asked || P.bad) { P.bad = false; P.asked = true; P.img.src = at(DIR + P.name + "-h13.webp" + V); }
    return P.img.decode().then(() => true, () => !(P.bad = !(P.img.complete && P.img.naturalWidth)));
  };
  api.land = { img: PIC.land.img, load: () => ensure(PIC.land) };
  const first = ensure(PIC.water), loaded = new Promise(ok => { document.readyState === "complete" ? ok() : addEventListener("load", ok, { once: true }); setTimeout(ok, 6000); });
  first.then(() => ensure(PIC.gate)).then(() => loaded).then(async () => { for (const n of ["cliff", "river", "land"]) await ensure(PIC[n]); });

  /* ---------- words ---------- */
  const words = document.createElement("div"); words.id = "pp-words"; words.setAttribute("aria-hidden", "true");
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }, tidy = s => s.replace(/\s+/g, " ").trim();
  const linesOf = h => { const spans = [...h.children].map(e => tidy(e.textContent)).filter(Boolean); if (spans.length > 1) return spans; const em = h.querySelector("em"), all = tidy(h.textContent), a = em && tidy(em.textContent); return a && all.startsWith(a) && all !== a ? [a, tidy(all.slice(a.length))] : [all]; };
  const W = {};
  const block = (id, title, zh, view) => {
    const w = el("div", view ? "w v" : "w"), t = el("div", "t"); t.lang = "en"; let i = 0;
    for (const line of title) { const s = el("span", "a", line); s.style.setProperty("--i", i++); t.append(s); } w.append(t);
    if (zh) { const z = el("div", "z a", zh); z.lang = "zh-Hant"; z.style.setProperty("--i", i++); w.append(z); }
    words.append(w); return W[id] = w;
  };
  function build() {
    for (const id of ["innovation", "convergence", "value", "perspective"]) { const c = document.getElementById("chapter-" + id), h = c && c.querySelector("h2"), z = c && c.querySelector(".fi-copy-zh"); if (h) block(id, linesOf(h), z ? tidy(z.textContent) : "", id === "perspective"); }
    if (W.perspective) {
      const g = el("div", "g"); g.append(el("i", "h"), el("i", "s"));
      [["AI QUANT TRADING", "AI 量化交易"], ["PUBLIC EQUITIES", "上市櫃投資"], ["PRE-IPO INVESTMENT", "未上市與 PRE-IPO"], ["DERIVATIVE STRATEGIES", "衍生性商品"]].forEach(([en, zh], i) => { const c = el("div", "c a"); c.style.setProperty("--i", i); c.append(el("small", "", en), el("b", "", zh)); g.append(c); });
      W.perspective.append(g);
    }
    if (Object.keys(W).length) html.setAttribute("data-pp-words", "");
  }
  /* the first line lives in rise.js's own layer, which is made later */
  function buildWater() { if (W.water) return; const h = document.querySelector("#xs-sea .xs-sea-t"); if (!h) return; block("water", linesOf(h), ""); html.setAttribute("data-pp-words", "all"); measure(); }
  /* one block at a time; it leaves the way the ride goes and the next one follows from the other side */
  function say(id, four, dir) {
    const key = id + (four ? "+" : ""); if (S.words === key) return; const was = S.words.replace("+", ""); S.words = key;
    if (W.perspective && id === "perspective") { const v = W.perspective; if (was !== id) { v.classList.add("set"); v.classList.toggle("four", four); up(); v.offsetWidth; v.classList.remove("set"); } else { v.classList.toggle("four", four); up(); } }
    if (was === id) return;
    if (W[was]) { W[was].style.setProperty("--dy", dir < 0 || was === "water" ? "16px" : "-12px"); W[was].classList.remove("on"); }
    if (W[id]) { const w = W[id]; w.classList.add("set"); w.style.setProperty("--dy", dir < 0 && id !== "water" ? "-14px" : "18px"); w.offsetWidth; w.classList.remove("set"); w.offsetWidth; w.classList.add("on"); }
  }
  const M = { up: [80, 150], tView: 0, tFour: 0, vh: 0, frame: innerHeight };
  function up() { if (W.perspective) W.perspective.style.setProperty("--up", M.up[W.perspective.classList.contains("four") ? 1 : 0] + "px"); }

  /* ---------- layout: only when the screen changes, never in a frame ---------- */
  const G = { W: 0, H: 0 };
  function layout() {
    const w0 = root.offsetWidth || innerWidth, h0 = root.offsetHeight || innerHeight; G.W = w0; G.H = h0;
    for (const P of Object.values(PIC)) {
      const [keep, to] = wideScreen() ? P.side : P.keep, w = Math.max(w0, h0 * P.a), h = w / P.a, x = (w0 - w) / 2, y = Math.min(0, Math.max(h0 - h, h0 * to - keep * h)); P.box = [x, y, w, h]; P.tr = "";
      const ox = P === PIC.land ? 0 : P.eye[0] * w, oy = P === PIC.land ? 0 : P.eye[1] * h;
      P.img.style.cssText += `;left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform-origin:${ox.toFixed(1)}px ${oy.toFixed(1)}px`;
    }
    M.frame = innerHeight; if (api.logo) { shiftLogo(); api.logo.tr = ""; } measure();
  }
  function measure() {
    if (!words.isConnected) return; const vh = innerHeight; let floor = vh; M.vh = vh;
    /* what stands at the bottom of the screen: the pill, on tablets the row of round marks with its label. The words stand above it. */
    for (const e of document.querySelectorAll("#ru-chrome .ru-pill,#ru-chrome .ru-dots,#ru-chrome .ru-dots *")) { const r = e.getBoundingClientRect(); if (r.height > 2 && r.width > 2 && r.top > vh * .6) floor = Math.min(floor, r.top); }
    if (floor < vh && !wideScreen()) words.style.setProperty("--b", Math.round(vh - floor + Math.max(26, Math.min(42, vh * .045))) + "px"); else words.style.removeProperty("--b");
    words.style.setProperty("--fit", 1); const avail = words.clientWidth - 48; let wide = 0; const line = document.createRange(); for (const s of words.querySelectorAll(".t .a")) { line.selectNodeContents(s); wide = Math.max(wide, line.getBoundingClientRect().width); }
    if (!wideScreen() && wide > avail) words.style.setProperty("--fit", (avail / wide).toFixed(4));
    const v = W.perspective; if (!v) { S.stamp++; return; } const t = v.querySelector(".t"), z = v.querySelector(".z"), g = v.querySelector(".g"), gap = z ? parseFloat(getComputedStyle(z).marginTop) || 14 : 14;
    M.up = [z ? z.offsetHeight + gap : 0, g.offsetHeight + gap * .55]; const bottom = parseFloat(getComputedStyle(v).bottom) || 100; M.tView = M.frame - bottom - M.up[0] - t.offsetHeight; M.tFour = M.frame - bottom - M.up[1] - t.offsetHeight; up(); S.stamp++;   // M.frame: the picture stays where it is when the address bar goes away
  }
  S.stamp = 0;
  const wideScreen = () => innerWidth > innerHeight && innerHeight <= 560;
  let sizeT = 0; addEventListener("resize", () => { clearTimeout(sizeT); sizeT = setTimeout(() => { if (Math.abs(innerWidth - G.W) > 1 || Math.abs(root.offsetHeight - G.H) > 1) layout(); else if (Math.abs(innerHeight - M.vh) > 1) measure(); kick(); }, 120); });

  const mount = () => { if (!root.isConnected && document.body) { document.body.prepend(root); layout(); } if (!words.isConnected && document.body && document.readyState !== "loading") { build(); document.body.append(words); layout(); document.fonts && document.fonts.ready.then(measure); } };
  mount(); document.addEventListener("DOMContentLoaded", mount, { once: true });

  /* ---------- the LOGO: its own small canvas; asleep whenever the water is not on the screen ---------- */
  let logo = null, awake = false;
  /* the glass bends the water picture: tell it where that picture really lies (it assumes object-fit cover on innerWidth x innerHeight) */
  const shiftLogo = () => { const [x, y, w] = PIC.water.box, i = PIC.water.img, k = Math.max(innerWidth / i.naturalWidth, innerHeight / i.naturalHeight), s = w / (i.naturalWidth * k); if (s > 0 && Number.isFinite(s)) logo.dolly({ scale: s, ox: 0, oy: 0, x: x - s * (innerWidth - i.naturalWidth * k) / 2, y: y - s * (innerHeight - i.naturalHeight * k) / 2 }); };
  const glass = import(at("prototypes/home/phone-logo.js" + V)); glass.catch(() => { });      // beside the picture, not after it
  first.then(() => glass).then(m => m.createPhoneLogo({ parent: root, picture: PIC.water.img, svgUrl: at("images/logo.svg"), reduced: calm.matches, before: low }))
    .then(l => { logo = api.logo = l; S.logo = "ready"; html.setAttribute("data-phone-logo", ""); shiftLogo(); S.stamp++; kick(); }).catch(error => { S.logo = "failed: " + (error && error.message || error); console.warn("phone logo: the picture stays without it", error); });
  function sleep(yes) { if (!logo || awake === !yes) return; awake = !yes; yes ? logo.sleep() : logo.wake(S.woken !== true); S.woken = true; logo.canvas.style.visibility = yes ? "hidden" : "visible"; }

  /* ---------- the ride ---------- */
  const spring = x => ({ x, to: x, v: 0 });
  const move = (s, dt, w) => { if (s.x === s.to && !s.v) return false; const d = s.x - s.to, e = Math.exp(-w * dt), c = (s.v + w * d) * dt; s.v = (s.v - w * c) * e; s.x = s.to + (d + c) * e; if (Math.abs(s.x - s.to) < 5e-4 && Math.abs(s.v) < 5e-3) { s.x = s.to; s.v = 0; } return true; };
  const mix = [spring(0), spring(0), spring(0)], turn = [spring(1), spring(1), spring(1)], four = spring(0), coast = spring(0), zoom = spring(T.from);
  let ui = null, askN = 0, still = 0, warmed = -1, lastDir = 1;
  function read() {
    const R = window.__RISE__ && window.__RISE__.state, J = window.__MONTIS_STUDY__ && window.__MONTIS_STUDY__.journey, A = window.__FLOW2_AFTER__, O = A && A.state && A.state.open, VP = window.__PHONE_VIEW_PIC__ && window.__PHONE_VIEW_PIC__.state;
    const stage = html.dataset.flow2After || "off", ready = !!R && R.stage === "ready"; S.after = stage;
    if (ready && R.state === "gorge" && R.p > S.total) S.total = R.p;
    S.under = !R || (ready ? R.state === "gorge" : !/^failed/.test(R.stage || "")); S.k = !S.under ? 1 : ready ? clamp01(1 - R.p / S.total) : 0; if (J) S.p = +J.progress || S.p;
    S.dive = stage === "off" ? 0 : stage === "in" ? 1 : O && Number.isFinite(O.brush) ? clamp01(O.brush) : S.dive;
    ui = ui || document.querySelector(".finnovation-ui"); let n = SCENE[ui && ui.dataset.chapter]; if (n === undefined) n = S.scene;
    if (S.under) n = 0; else if (stage !== "off") n = 4; else if (VP) n = VP.phase === "in" || VP.phase === "view" ? Math.max(3, n) : Math.min(2, n);
    if (n !== S.scene) { lastDir = n > S.scene ? 1 : -1; S.scene = n; const my = ++askN, P = PIC[NAMES[n]]; ensure(P).then(() => { if (my === askN) { S.go = n; kick(); } }); }
  }
  const show = (P, on) => { if (P.shown !== on) { P.shown = on; P.img.style.display = on ? "block" : "none"; } };
  const put = (P, o, tr) => { show(P, !P.bad); const os = o > .997 ? "1" : o.toFixed(3); if (P.o !== os) P.img.style.opacity = P.o = os; if (P.tr !== tr) P.img.style.transform = P.tr = tr; };
  const dim = (e, o) => { const s = o < .003 ? "0" : o.toFixed(3); if (e.o !== s) e.style.opacity = e.o = s; };
  const TR = (x, y, s) => `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(5)})`;
  function paint() {
    const quiet = calm.matches ? 0 : 1, H = G.H, k = S.k, [a, b, c] = mix.map(m => m.x), gone = i => 1 - sm((mix[i].x - T.fade[0] - T.fade[2] * turn[i].x) / (T.fade[1] - T.fade[0])), pw = (m, e) => Math.pow(clamp01(m), e);
    const w = S.under ? 1 - span(T.cut, k) : 0, in01 = clamp01((k - T.cut[0] + .06) / (1.06 - T.cut[0])), ar = quiet * (1 - out3(in01)), glide = i => quiet * T.coast * Math.max(-1, Math.min(1, coast.x - i)), p = zoom.x;
    /* the water: up to the bright surface and through it */
    if (w > .002) put(PIC.water, w, TR(0, quiet * k * k * T.climb * H, 1 + quiet * T.zoom * k * k)); else show(PIC.water, false);
    /* the canyon: the old picture comes towards you and dissolves, the next one is already moving the same way under it */
    const near = !S.under || k > .015, oa = gone(0), ob = gone(1), oc = gone(2), dolly = from => quiet * T.dolly * Math.max(-.2, p - from);
    const size = (from, i, before, after, push, e) => Math.max(1, (T.near + dolly(from) + glide(i)) * (1 - quiet * T.back * (1 - clamp01(before)))) * (1 + quiet * push * pw(after, e));
    if (near && oa > .002) put(PIC.gate, oa, TR(0, -.05 * H * ar, size(T.from, 0, 1, a, T.push, 1.25) * (1 + .2 * ar))); else show(PIC.gate, false);
    if (near && ob > .002 && (a > .002 || warmed === 1)) put(PIC.cliff, ob, TR(0, 0, size(5.5, 1, a, b, T.push, 1.25))); else show(PIC.cliff, false);
    /* canyon to view: the camera rises and tilts down - the canyon moves up and away, the land follows from below, near at first, and falls back into its frame */
    if (near && oc > .002 && (b > .002 || warmed === 2)) { const s = size(6.35, 2, b, c, .26, 1.2), [, y, , h] = PIC.river.box, e = PIC.river.eye[1]; put(PIC.river, oc, TR(0, Math.min(0, Math.max(-quiet * T.lift * H * pw(c, 1.2), H - y - h * (e + (1 - e) * s))), s)); } else show(PIC.river, false);
    if (near && (c > .002 || warmed === 3)) put(PIC.land, 1, land(c, four.x, S.dive, quiet)); else show(PIC.land, false);
    root.classList.toggle("is-land", c > .5);
    /* the ground under the words */
    const open = 1 - span([.3, .85], S.dive), v = span([.15, .6], c); dim(low, (.62 * w + .9 * (1 - w)) * (1 - v)); dim(deep, v * (.84 + .16 * four.x) * open); dim(top, 1 - .2 * w);
  }
  /* the view's framing: where the middle of the mark stands and how near we are. View: centred over the words; strategies: higher; into the sea: back to the
     middle of the screen, where the round window opens, and on towards it. */
  function land(c, f, dive, quiet) {
    const [x0, y0, w, h] = PIC.land.box, H = G.H, Wd = G.W, off = quiet * (1 - clamp01(c)), d = sm(dive / .34), head = 76, wide = wideScreen();
    const yA = wide ? H * .5 : (head + (M.tView || H * .7)) / 2 + H * .045, yB = wide ? H * .5 : (head + (M.tFour || H * .6)) / 2 + H * .008;
    let s = (1.03 + .05 * f * quiet - quiet * T.coast * Math.max(-1, Math.min(1, coast.x - 3))) * (1 + .3 * off) * (1 + quiet * (.16 * d + .5 * dive * dive)), y = yA + (yB - yA) * f + off * H * T.lift; y += (H * .5 - y) * d;
    if (!wide) s = Math.max(s, (H * .9 - y) / (h * (1 - PIC.land.eye[1])), y / (h * PIC.land.eye[1]));   // never a bare edge (the last tenth lies under the solid ground)
    return TR(Wd / 2 - x0 - PIC.land.eye[0] * w * s, Math.min(-y0, y - y0 - PIC.land.eye[1] * h * s), s);
  }
  function talk() {
    const chrome = html.classList.contains("ru-on") || !html.hasAttribute("data-rise-ui"); if (!chrome) return;
    buildWater(); let id = "", f = false;
    if (S.after !== "off" && S.dive > .1) id = ""; else if (S.under && S.k < (S.up ? .09 : .012)) id = "water"; else if (S.under && S.k < .76) id = "";
    else { const n = S.go, m = n === 0 ? 1 - mix[0].x : n === 1 ? Math.min(mix[0].x, 1 - mix[1].x) : n === 2 ? Math.min(mix[1].x, 1 - mix[2].x) : mix[2].x; if (m > .5) { id = ["innovation", "convergence", "value", "perspective", "perspective"][n]; f = n === 4; } }
    say(id, f, S.after !== "off" && S.dive > .1 ? 1 : lastDir);
  }
  let raf = 0, last = 0, key = "", timer = 0;
  function loop(now) {
    raf = 0; if (document.hidden) { last = 0; return; } const dt = last ? Math.min(.05, (now - last) / 1e3) : 1 / 60; last = now;
    read(); if (S.after === "in") { if (S.on) { S.on = false; root.classList.add("is-off"); sleep(true); talk(); } last = 0; clearTimeout(timer); timer = setTimeout(kick, 400); return; }
    if (!S.on) { S.on = true; root.classList.remove("is-off"); key = ""; }
    if (S.kWas !== undefined && Math.abs(S.k - S.kWas) > 1e-4) S.up = S.k < S.kWas;   // on the way back into the water its words may come while the ring still settles
    for (let i = 0; i < 3; i++) turn[i].to = 1 - (mix[i].to = S.go > i ? 1 : 0); four.to = S.go >= 4 ? 1 : 0; coast.to = S.go; zoom.to = Math.min(7.2, S.p);
    let live = false; for (const m of mix) live = move(m, dt, T.ride) || live; for (const m of turn) live = move(m, dt, 14) || live; live = move(four, dt, T.frame) || live; live = move(coast, dt, 1.7) || live; live = move(zoom, dt, 13) || live;
    /* at rest the next picture already lies, covered, under this one: nothing to decode when the finger moves on */
    still = live || S.k !== S.kWas ? 0 : still + dt; S.kWas = S.k; const warm = still > .35 && !S.under && S.go < 3 ? S.go + 1 : live && warmed > 0 ? warmed : -1; if (warm !== warmed) { warmed = warm; key = ""; if (warm > 0) { ensure(PIC[NAMES[warm]]); if (S.go > 0) ensure(PIC[NAMES[S.go - 1]]); } }
    const now2 = [S.k, S.dive, S.stamp, S.under, calm.matches].join(); if (live || now2 !== key) { key = now2; paint(); S.frames++; } talk();
    if (logo) { const vis = S.under && S.k < .56, c = logo.canvas.style; sleep(!vis || covered()); if (vis) { const m = calm.matches ? 0 : S.k, tr = `translate3d(0,${(m * 105).toFixed(2)}vh,0) scale(${(1 - m * .2).toFixed(4)})`, at = tr + S.k.toFixed(3); if (logo.tr !== at) { logo.tr = at; c.transform = tr; if (S.k > 0 || logo.faded) { logo.faded = true; c.transition = "none"; c.opacity = String(1 - sm((S.k - .3) / .24)); } } } }
    raf = requestAnimationFrame(loop);
  }
  let cover = true; const covered = () => { if (cover) { const c = document.getElementById("loader"); cover = !!c && !c.classList.contains("is-done") && !c.classList.contains("gate-gone"); } return cover; };
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) kick(); }); addEventListener("pageshow", kick);
  new MutationObserver(() => { clearTimeout(timer); kick(); }).observe(html, { attributes: true, attributeFilter: ["data-flow2-after"] });
  /* ---------- the four cards of 03 (12-23): one swipe is one card, never two and never between two; the cards stand side by side, so a sideways swipe works too ---------- */
  { let from = null, late = 0;
    const sea = () => { const w = window.__FLOW2_NEXT__ && window.__FLOW2_NEXT__.world; return w && w.open && w.leg === "sea" && html.dataset.flow2After === "in" && w.seaStops && w.seaStops.length > 1 ? w : null; };
    const near = (K, y) => K.reduce((b, v, i) => Math.abs(v - y) < Math.abs(K[b] - y) ? i : b, 0), opt = { capture: true, passive: true };
    addEventListener("touchstart", e => { clearTimeout(late); const w = sea(), t = e.touches[0]; from = w && e.touches.length === 1 ? { y: w.yt, k: near(w.seaStops, w.yt), px: t.clientX, py: t.clientY } : null; }, opt);
    addEventListener("touchmove", () => { if (from) setTimeout(() => { const w = from && sea(); if (!w) return; const K = w.seaStops, gap = (K[K.length - 1] - K[0]) / (K.length - 1), d = w.yt - from.y; if (Math.abs(d) > gap) w.scrollTo(from.y + Math.sign(d) * gap); }, 0); }, opt);
    const end = e => { const f = from, t = e.changedTouches && e.changedTouches[0]; from = null; if (!f || !t) return; const dx = t.clientX - f.px, dy = t.clientY - f.py;
      late = setTimeout(() => { const w = sea(); if (!w) return; const K = w.seaStops, n = K.length - 1, gap = (K[n] - K[0]) / n, d = w.yt - f.y, side = Math.abs(dx) > 36 && Math.abs(dx) > 1.4 * Math.abs(dy);
        const step = side ? -Math.sign(dx) : Math.abs(d) < gap * .1 ? 0 : Math.sign(d), to = K[Math.max(0, Math.min(n, f.k + step))]; if (Math.abs(to - w.yt) > .5) w.scrollTo(to); }, 40); };
    addEventListener("touchend", end, opt); addEventListener("touchcancel", end, opt); }
  Object.assign(api, { layout, measure, words: W, pictures: PIC });
  kick();
})();
