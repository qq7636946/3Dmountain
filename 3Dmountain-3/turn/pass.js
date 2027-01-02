/* 換頁（2027-01-02 第三版，取代 turn.js、load.js、water.js、index3/turn.js）：七頁共用這一支，流程只有三步
     1 退場　點連結 → 字收起來、整頁淡成深藍、載入圓環浮出來 → 換網址
     2 載入　下一頁的第一個畫面就是同一片深藍、同一個圓環，從 0 數到 100；3D、貼圖都在後面準備好、試畫過
     3 進場　走到 100，水面從圓環中間打開（和首頁同一支 index-v4/end/water-edge.js），字跟著進來
   每一頁要寫的：
     <html data-page-turn>，首頁寫 data-page-turn="home"（它自己有 #loader，這裡只管退場和出錯時重來）
     <head> 裡、其他程式的前面放 <script src="turn/pass.js">（不要 defer）
     內頁準備到哪裡叫 __LOAD__.step(0–1)，全部好了叫 __LOAD__.done()；一直沒有叫，T.most 之後自己打開
     可以不寫：__TURN_PAGE__ = { leave() 字收起來, enter() 水面打開了, back() 從上一頁回來 }
   ?turn=0 ＝ 一般連結；系統設定「減少動態」時只有淡入淡出。 */
(function (w, d) {
  "use strict";
  const h = d.documentElement; if (w.__TURN__ || !h.hasAttribute("data-page-turn")) return;
  /* 毫秒。out 退場淡成深藍、dial 圓環晚多久浮出來、least 圓環最少轉多久、most 最多等多久、stuck 換網址一直沒成功就回來、calm 打開前最多等畫面順下來多久 */
  const T = { out: 440, dial: 120, least: 600, most: 16000, stuck: 20000, calm: 1200, still: 700 },
    own = h.getAttribute("data-page-turn") === "home", Q = new URLSearchParams(location.search), ON = Q.get("turn") !== "0", less = matchMedia("(prefers-reduced-motion: reduce)"), coarse = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 900,
    raf = w.requestAnimationFrame.bind(w), caf = w.cancelAnimationFrame.bind(w), next = () => new Promise(r => raf(r)), sleep = ms => new Promise(r => setTimeout(r, ms)), now = () => performance.now(), warn = e => console.warn("turn:", e?.message || e), page = () => w.__TURN_PAGE__, clamp = v => Math.min(1, Math.max(0, v)),
    store = { get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch { } } };
  const nav = performance.getEntriesByType?.("navigation")[0]?.type, came = (store.get("fi-go") || 0) > Date.now() - 2e4, again = store.get("fi-back"); store.set("fi-go"); store.set("fi-back");
  w.__BACK__ = nav === "back_forward" || (again || 0) > Date.now() - 3e4;      /* 按上一頁回來的，或出錯自己重來的：回到剛才的位置 */

  /* ---------- 樣子：和首頁的 #loader 同一組數字 ---------- */
  const css = d.createElement("style"); css.textContent =
    "#turn-load{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;margin:0;z-index:2147483645;overflow:hidden;touch-action:none;opacity:.997;color:#f4f9fc;background:radial-gradient(70% 55% at 50% 0%,rgb(120 170 210/.14),rgb(120 170 210/0) 70%),radial-gradient(120% 95% at 50% 42%,rgb(24 54 79),rgb(16 42 66) 46%,rgb(10 28 47))}" +      /* .997：全不透明的話瀏覽器會跳過底下那一頁，打開的時候才畫就會頓 */
    "#turn-load .tl-dial{--p:0;--d:300px;position:absolute;left:50%;top:50vh;top:50svh;width:var(--d);height:var(--d);margin:calc(var(--d)/-2);display:grid;place-items:center;will-change:transform,opacity}" +
    "#turn-load svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);fill:none;stroke-linecap:butt}" +
    "#turn-load .in{stroke:rgb(206 230 246/.2);stroke-width:1}#turn-load .tr{stroke:rgb(176 212 236/.2);stroke-width:4}#turn-load .tk{stroke:rgb(206 230 246/.3);stroke-width:10;stroke-dasharray:.15 .85;stroke-dashoffset:.075}#turn-load .tq{stroke:rgb(206 230 246/.46);stroke-width:14;stroke-dasharray:.005 .995;stroke-dashoffset:.0025}#turn-load .on{stroke:#c3e8ff}#turn-load .go{stroke:#fff;stroke-width:24;stroke-dasharray:100;stroke-dashoffset:calc((100 - var(--p))*1px)}" +
    "#turn-load i{position:absolute;border-radius:50%}#turn-load .arc{inset:calc(var(--d)*.0567);background:conic-gradient(#1c7fd6,#55abea calc(var(--p)*.45%),#c3e6fb calc(var(--p)*.85%),#fff calc(var(--p)*1%),transparent 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 4.4px),#000 calc(100% - 3.8px),#000 calc(100% - .4px),transparent);mask:radial-gradient(farthest-side,transparent calc(100% - 4.4px),#000 calc(100% - 3.8px),#000 calc(100% - .4px),transparent)}" +
    "#turn-load .head,#turn-load .dot{left:50%;background:#fff}#turn-load .head{width:4px;height:4px;margin-left:-2px;top:calc(var(--d)*.0567);transform-origin:50% calc(var(--d)*.4433);transform:rotate(calc(var(--p)*3.6deg));box-shadow:0 0 9px 1px rgb(196 234 255/.75)}" +
    "#turn-load .dot{width:5px;height:5px;margin-left:-2.5px;top:calc(var(--d)*.1267 - 2.5px);transform-origin:50% calc(var(--d)*.3733 + 2.5px);background:#a9dcff;box-shadow:0 0 8px rgb(150 214 255/.8);will-change:transform}#turn-load .is-b{width:4px;height:4px;margin-left:-2px;top:calc(var(--d)*.1267 - 2px);transform-origin:50% calc(var(--d)*.3733 + 2px);opacity:.7}" +
    "#turn-load p{position:relative;margin:0;display:flex;align-items:baseline;gap:2px;font:300 38px/1 'DM Sans',system-ui,sans-serif;letter-spacing:-.02em;font-variant-numeric:tabular-nums;transition:opacity .18s linear}#turn-load p b{font-weight:300}#turn-load p small{position:absolute;left:100%;bottom:5px;margin-left:3px;font-size:14px;line-height:1;letter-spacing:0;opacity:.7}#turn-load.is-open p{opacity:0}#turn-load.is-open{background:none;opacity:1;pointer-events:none}" +
    "#turn-water{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;z-index:2147483644;pointer-events:none}@media (max-width:760px),(max-height:480px){#turn-load .tl-dial{--d:min(244px,62vh)}}" +
    ".turn-out .iv-say{opacity:0!important;transition:opacity .24s linear!important}.turn-out .l>span{transform:translate3d(0,-108%,0)!important;opacity:0!important;transition:transform .36s cubic-bezier(.5,0,.75,.4) calc(var(--i,0)*16ms),opacity .24s linear calc(var(--i,0)*16ms + 50ms)!important}" +
    "@view-transition{navigation:none}" + (own ? "" : "#loader{display:none!important}");      /* 最新消息原本自己的載入畫面 */
  h.appendChild(css);

  let L = null, ring, num, v = 0, to = 0, at = 0, was = 0, t0 = 0, shown = -1, over = true, full = [], spun = [];
  function dial() {
    const C = (k, r, n) => `<circle class="${k}" cx="150" cy="150" r="${r}"${n ? ` pathLength="${n}"` : ""}/>`;
    L = d.createElement("div"); L.id = "turn-load"; L.innerHTML = `<div class="tl-dial" role="status" aria-label="載入中"><svg viewBox="0 0 300 300" aria-hidden="true"><mask id="tlGo" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300">${C("go", 141, 100)}</mask>${C("in", 112)}${C("tr", 131)}${C("tk", 142, 120)}${C("tq", 144, 4)}<g mask="url(#tlGo)">${C("tk on", 142, 120)}${C("tq on", 144, 4)}</g></svg><i class="arc"></i><i class="head"></i><i class="dot"></i><i class="dot is-b"></i><p aria-hidden="true"><b>0</b><small>%</small></p></div>`;
    ring = L.firstChild; num = L.querySelector("b"); shown = -1; v = to = 0;
    if (!less.matches) L.querySelectorAll(".dot").forEach((e, i) => e.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: i ? 15000 : 9000, iterations: Infinity, iterationStart: i ? .47 : 0 }));
    h.appendChild(L);
  }
  /* 數字追著目標走，等的時候也慢慢往前一點點，不會停在同一個數字 */
  function count(start) {
    over = false; to = Math.max(to, start); t0 = was = at = now();
    (function tick(t) { if (over) return; const dt = Math.min(.1, (t - was) / 1000 || 0); was = t; const goal = to >= 1 ? 1 : Math.min(.96, to + .07 * (1 - Math.exp(-(t - at) / 2500))); v += (goal - v) * (1 - Math.exp(-dt * (to >= 1 ? 20 : 4.5))); if (goal - v < .004) v = goal; const n = Math.round(v * 100); if (n !== shown) { shown = n; num.textContent = n; ring.style.setProperty("--p", n); } if (v >= 1 && t - t0 > T.least) { full.splice(0).forEach(f => f()); return; } raf(tick); })(t0);
  }
  const step = k => { if (k > to) { to = k; at = now(); } }, filled = () => { step(1); return new Promise(r => { full.push(r); setTimeout(r, 1800); }); };

  /* ---------- 畫面擋著的時候，滾輪、手指、鍵盤先不送進頁面 ---------- */
  const KINDS = ["wheel", "touchstart", "touchmove", "touchend", "pointerdown", "mousedown", "keydown", "click"]; let shut = false;
  const stop = e => { if (!e.isTrusted || e.type === "keydown" && (e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key))) return; e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); },
    lock = on => { if (on === shut) return; shut = on; for (const k of KINDS) w[on ? "addEventListener" : "removeEventListener"](k, stop, { capture: true, passive: false }); };

  /* ---------- 水面：首頁開場那一支。用完把畫布和記憶體還回去 ---------- */
  let water = null; const edge = () => water ||= (async () => {
    const { createWaterEdge } = await import(new URL("index-v4/end/water-edge.js", d.baseURI).href), host = d.createElement("div"); host.id = "turn-water"; (d.body || h).append(host);
    const r = ring.getBoundingClientRect(), e = createWaterEdge({ host, y: clamp((r.y + r.height / 2) / (L.clientHeight || innerHeight)) }); e.host = host; await e.ready; return e;
  })().catch(e => { warn(e); return null; });
  const dry = async () => { const e = await water; water = null; if (e) { e.dispose(); e.host.remove(); } };
  const calm = (most = T.calm) => new Promise(ok => { let n = 0, last = 0, end = false; const fin = () => { if (!end) { end = true; clearTimeout(late); ok(); } }, late = setTimeout(fin, most); raf(function f(t) { if (end) return; n = last && t - last < 34 ? n + 1 : 0; last = t; n >= 6 ? fin() : raf(f); }); });
  /* 圓環走滿 → 水面從圓環打開；沒有 WebGL、減少動態就淡出 */
  async function open(enter) {
    await Promise.all([filled(), calm()]); let went = false; const go = () => { if (went) return; went = true; lock(false); try { enter(); } catch (e) { warn(e); } };
    const e = less.matches ? null : await Promise.race([edge(), sleep(700)]), box = L, R = ring.offsetWidth * .3733; let k = 1, ok = false; over = true;
    try { ok = !!e && await e.open((t, r) => { if (!t) box.classList.add("is-open"); else if (t > .04) lock(false); const o = 1 - clamp((r - 30) / 210); if (o !== k) { k = o; ring.style.transform = `scale(${Math.max(1, (r + 14) / R).toFixed(3)})`; ring.style.opacity = o.toFixed(3); } if (r > innerHeight * .2) go(); }); } catch (x) { warn(x); }
    go(); if (!ok) { box.style.transition = "opacity .5s linear"; await next(); box.style.opacity = 0; await sleep(540); } box.remove(); if (L === box) L = null; setTimeout(dry, 200);
  }

  /* ---------- 進場（內頁）---------- */
  let asked = false; const LOAD = own || Q.get("load") === "0" ? null : {
    up: true, quiet: false, hosted: false, flow: null, late: false, rested: false, img: null, glow: null, get el() { return L; }, get dial() { return ring; }, get asked() { return asked; }, tune: T,
    step, full: filled, free: () => lock(false), rest: () => lock(false), gone() { },
    done() { if (asked) return; asked = true; open(() => { LOAD.up = false; try { page()?.enter?.({ from: "" }); } catch (e) { warn(e); } saved(); }).catch(e => { warn(e); LOAD.up = false; lock(false); L?.remove(); L = null; }); }
  };
  if (LOAD) { w.__LOAD__ = LOAD; h.classList.add("is-all"); dial(); lock(true); count(.06); if (!came) ring.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, fill: "backwards" }); raf(() => raf(() => { if (!less.matches) edge(); })); setTimeout(() => LOAD.done(), T.most); }
  else if (!own) h.classList.add("is-all");
  addEventListener("fi-live", () => LOAD?.done());

  /* ---------- 退場 ---------- */
  let busy = false, stuck = 0, held = null, last = 0; const kept = new Map;
  /* 蓋住以後這一頁的 3D 就停，電腦只忙下一頁 */
  function hold(on) {
    if (on === !!held) return;
    if (on) { held = w.requestAnimationFrame; w.requestAnimationFrame = f => { kept.set(--last, f); return last; }; w.cancelAnimationFrame = i => { kept.delete(i) || caf(i); }; }
    else { w.requestAnimationFrame = held; w.cancelAnimationFrame = caf; held = null; raf(t => { for (const [i, f] of [...kept]) { kept.delete(i); try { f(t); } catch (e) { warn(e); } } }); }
  }
  const tell = s => { s ? h.setAttribute("data-change", s) : h.removeAttribute("data-change"); w.dispatchEvent(new CustomEvent("fi-change", { detail: { state: s || "home" } })); };
  const words = out => { h.classList.toggle("turn-out", out); if (out) try { page()?.leave?.({}); } catch (e) { warn(e); } };
  const menu = () => { const b = d.querySelector('[aria-controls="cm-menu"][aria-expanded="true"]'); if (b) b.click(); };
  async function cover() {
    if (L) return; dial(); const ms = less.matches ? 200 : T.out; ring.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, delay: T.dial, fill: "backwards", easing: "linear" });
    await Promise.race([L.animate([{ opacity: 0 }, { opacity: .997 }], { duration: ms, fill: "backwards", easing: "cubic-bezier(.4,0,.5,1)" }).finished.catch(() => { }), sleep(ms + 400)]);
  }
  async function go(href) {
    const u = new URL(href, location.href); if (busy || saving) return; if (!ON) { location.href = u.href; return; }
    busy = true; lock(true); tell("going"); words(true); await Promise.all([cover(), sleep(T.out + T.dial)]);
    tell("covered"); hold(true); menu(); store.set("fi-go", Date.now()); store.set("fi-try"); stuck = setTimeout(back, T.stuck); location.href = u.href;
  }
  /* 瀏覽器把這一頁從記憶裡拿回來（上一頁）、或換網址沒有成功：圓環很快走滿，同一個水面打開 */
  async function back() {
    clearTimeout(stuck); if (!busy) return; tell(""); hold(false); await next(); edge(); count(.5);
    await open(() => { words(false); try { page()?.back?.(); } catch (e) { warn(e); } }); busy = false;
  }

  /* ---------- 手機：離開時把顯示卡的記憶體全部還回去，下一頁才不會因為不夠而畫不出來；按上一頁回來就重新載入 ---------- */
  const GLS = [], gc = HTMLCanvasElement.prototype.getContext; let left = false;
  if (coarse && w.WeakRef) HTMLCanvasElement.prototype.getContext = function (k) { const g = gc.apply(this, arguments); if (g && /webgl/.test(k) && !GLS.some(r => r.deref() === g)) GLS.push(new WeakRef(g)); return g; };
  addEventListener("pagehide", () => { if (!coarse) return; left = w.__LEFT__ = true; for (const r of GLS) try { const g = r.deref(); if (g && !g.isContextLost()) g.getExtension("WEBGL_lose_context")?.loseContext(); } catch { } });
  const reload = () => { store.set("fi-back", Date.now()); location.reload(); };
  addEventListener("pageshow", e => { if (!e.persisted) return; clearTimeout(stuck); store.set("fi-go"); left ? reload() : back(); });
  d.addEventListener("visibilitychange", () => { if (!d.hidden && left) sleep(400).then(() => left && reload()); });

  /* ---------- 出錯：載入圓環蓋上，自己重來，不叫人按重新整理 ----------
     網路斷了就等它回來、頁面在背景就等它回到前面。三分鐘內重來三次還是不行（例如瀏覽器不能跑 3D）才換成 fallback（沒有 3D 的版本） */
  let saving = false; const saved = () => setTimeout(() => { if (!saving) store.set("fi-try"); }, 2e4);
  const online = () => navigator.onLine !== false ? Promise.resolve() : new Promise(r => { const f = () => { removeEventListener("online", f); r(); }; addEventListener("online", f); setTimeout(f, 9000); });
  async function rescue(why, fallback) {
    if (saving || busy || left) return; saving = true; console.warn("重新載入：", why); let n = store.get("fi-try"); n = n && Date.now() - n.t < 18e4 ? n.n : 0;
    if (why === "none" || n > 2) return fallback ? fallback() : LOAD?.done();
    if (!L && !d.getElementById("loader")?.isConnected || d.getElementById("loader")?.classList.contains("is-open")) { dial(); count(.06); }
    while (d.hidden || navigator.onLine === false) await sleep(300); await sleep([500, 2500, 6000][n]); store.set("fi-try", { n: n + 1, t: Date.now() }); reload();
  }
  /* 樣式或主程式沒下載到：樣式再拿幾次；主程式沒跑起來就整頁重來 */
  addEventListener("error", e => {
    const t = e.target; if (!t || t === w) return;
    if (t.tagName === "LINK" && t.rel === "stylesheet" && (t.n = (t.n || 0) + 1) < 7) { const c = t.cloneNode(); c.n = t.n; online().then(() => sleep(400 * t.n)).then(() => t.replaceWith(c)); }
    else if (t.tagName === "SCRIPT" && (t.src ? new URL(t.src).origin === location.origin : t.type === "module") && (own ? !w.__BORN__ : LOAD?.up)) rescue("程式沒有下載到");
  }, true);

  /* ---------- 哪些連結、先抓什麼 ---------- */
  const base = u => u.pathname.replace(/index\.html$/, ""), plain = u => base(u) + u.search;
  const mine = a => { /* 網站自己的頁面；同一頁的段落、分類和頁碼（?cat=…#all）、下載、新視窗不算 */
    if (!a || a.hasAttribute("download") || a.target && a.target !== "_self") return null; let u; try { u = new URL(a.href); } catch { return null; }
    return u.origin === location.origin && /(\.html|\/)$/.test(u.pathname) && !/\/wp-[^/]+\//.test(u.pathname) && plain(u) !== plain(location) && !(u.hash && base(u) === base(location)) ? u : null;
  };
  const seen = new Set, soon = a => { const u = ON && mine(a); if (!u || seen.has(u.pathname + u.search)) return; seen.add(u.pathname + u.search);
    if (HTMLScriptElement.supports?.("speculationrules")) { const s = d.createElement("script"); s.type = "speculationrules"; s.textContent = JSON.stringify({ prefetch: [{ source: "list", urls: [u.href], eagerness: "immediate" }] }); d.head.append(s); } else fetch(u.href, { priority: "low" }).catch(() => { }); };
  /* 滑鼠停在連結上：下一頁的程式、3D 檔案先抓進瀏覽器的暫存（寫在它的 <meta name="turn-files">）。手機和省流量模式不抓 */
  const packed = new Set; let dwell = 0;
  const pack = u => { if (packed.has(u.pathname) || busy) return; packed.add(u.pathname); fetch(u.href, { priority: "low" }).then(r => r.text()).then(async t => {
    const all = L => Promise.all(L.map(f => fetch(new URL(f, d.baseURI), { priority: "low" }).then(r => r.blob()).catch(() => { }))), meta = t.match(/<meta name="turn-files" content="([^"]*)"/)?.[1] || "";
    await all([...t.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^":]+\.(?:js|css)[^"]*)"/g)].map(m => m[1])); await all(meta.split(" ").filter(Boolean)); }).catch(() => packed.delete(u.pathname)); };
  if (ON) {
    for (const k of ["pointerover", "focusin", "touchstart"]) d.addEventListener(k, e => { const a = e.target.closest?.("a[href]"), u = mine(a); if (!u || busy) return; soon(a); clearTimeout(dwell); if (!coarse && !navigator.connection?.saveData) dwell = setTimeout(pack, 140, u); }, { passive: true });
    addEventListener("click", e => { const u = mine(e.target.closest?.("a[href]")); if (!u || busy || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return; e.preventDefault(); e.stopImmediatePropagation(); go(u.href); }, true);
  }
  if (own) addEventListener("load", () => saved(), { once: true });
  w.__RESCUE__ = rescue; w.__ONLINE__ = online;
  w.__TURN__ = { on: ON, get loading() { return !!LOAD?.up; }, arriving: false, from: "", tune: T, zoom: () => 1, soon, calm, go, ready: () => LOAD?.done(), gate: async () => { }, parts: async () => { h.classList.add("is-all"); }, get state() { return { busy, saving, left, up: !!L }; } };
})(window, document);
