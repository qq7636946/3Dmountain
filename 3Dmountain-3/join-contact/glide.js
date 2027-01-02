/* 加入我們、聯繫提案共用的頁面程式（2027-01-02 第二版）。
   起步和煞車是投資項目那一頁同一組彈簧；差別是一直往下滾的時候，中間的站直接滑過去、不會停一下再走；停手才停在最近的一站。手機一滑就是一站。
   scene.long ＝ 每一段路要走多久（1 ＝ 平常），飛得遠的那一段長一點，才不會覺得快。
   頁面要給的：run(make, { aa })　aa: false ＝ 場景自己的邊緣已經是柔的，不用瀏覽器再修邊（省）。make(gl, { phone, step, n }) 回傳 { size(寬, 高), draw(走到第幾站, 秒), play(走到第幾站)（可以不寫：場景自己還在動嗎） }。
   文字全部在 HTML：每一站是一個 <section class="st">，.way ＝ 標題和說明，.kit ＝ 這一站的卡片或表單，.veil ＝ 字後面壓暗的那一層。 */
const p = { calm: 170, dwell: 350, near: .06, follow: 4.8, top: .92, push: 3.4, rest: .036, idle: 4e3, rest0: 4e4 };
const W = window, doc = document, root = doc.documentElement, $ = s => doc.querySelector(s), x = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, w = (a, b, v) => (v = x((v - a) / (b - a)), v * v * (3 - 2 * v)), nap = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
const less = matchMedia("(prefers-reduced-motion: reduce)");

export async function run(make, { aa = true } = {}) {
  const cv = $("#stage"), run_ = $("#route-length"), plate = $(".plate"), ui = W.GO_UI, S = [...doc.querySelectorAll(".st")].map((e, i, a) => ({ e, i, id: e.id, mid: e.classList.contains("mid"), last: i === a.length - 1, r: e.dataset.side === "l" ? -1 : 1, way: e.querySelector(".way"), kit: e.querySelector(".kit"), face: e.querySelector(".kit .sheet") || e.querySelector(".kit"), veil: e.querySelector(".veil"), L: [...e.querySelectorAll(".way .l > *")], go: e.querySelector(".way .go"), cells: [...e.querySelectorAll(".kit [data-cell]")] })), A = S.length;
  doc.querySelector(".ux-rail")?.setAttribute("aria-label", S[0].e.dataset.name + "的章節");
  const say = doc.createElement("p"); say.className = "say-it"; say.setAttribute("aria-live", "polite"); doc.body.append(say);
  root.style.setProperty("--n", A);
  let gl, scene = null, ready = false, lost = false, flat = false, h = innerWidth, f = innerHeight, phone = h / f < .75, px = 1, k = 1, z = 800, M = 0, N = 0, U = 0, at = -1, hold = false, menu = false, touch = false, byHand = false, gs = -1, came = 0, ask = 0, dir = 1, y0 = 0, moved = 0, woke = 0, id = 0, was = 0, pace = 1, mt = 20, shown = false; const dts = [];

  /* ---------- 大小 ---------- */
  const cap = () => { const a = phone ? 2.2e6 : 3.9e6; return Math.max(.7, Math.min(W.devicePixelRatio || 1, phone ? 2.5 : 2, Math.sqrt(a / (h * f))) * k); };
  function fit() {
    h = innerWidth; f = cv.offsetHeight || innerHeight; phone = h / f < .75; px = cap(); z = Math.max(1, (run_.offsetHeight - f) / (A - 1));
    const a = Math.round(h * px), b = Math.round(f * px); if (gl && (cv.width !== a || cv.height !== b)) { cv.width = a; cv.height = b; } scene?.size(cv.width, cv.height, phone); ui?.measure();
    const wide = h / f >= 1, left = Math.max(h * .115, (ui?.left || 0) + 36), right = (ui?.right || h * .94) - 30; root.style.setProperty("--left", left.toFixed(0) + "px"); root.style.setProperty("--right", (h - right).toFixed(0) + "px"); root.classList.toggle("is-wide", wide); for (const s of S) s.key = "?";
  }
  /* 這一段要走多久；兩段之間慢慢換過去 */
  const slow = m => { const L = scene?.long; if (!L) return 1; m = x(m, 0, A - 1.001) - .5; const i = Math.floor(m), a = L[x(i, 0, L.length - 1)], b = L[x(i + 1, 0, L.length - 1)]; return a + (b - a) * w(.3, .7, m - i); };
  const on = n => Math.round(n * z), toN = y => x(y / z, 0, A - 1);

  /* ---------- 捲到哪、放行到哪一站（和投資項目同一套） ---------- */
  const sticky = t => { const e = Math.floor(t), n = t - e; return e + n - 1.2533 * Math.sin(6.28319 * n) / 6.28319 + .3133 * Math.sin(12.56637 * n) / 12.56637; };
  const want = () => { const r = Math.min(.07, 60 / z); return x(dir > 0 ? Math.ceil(N - r) : Math.floor(N + r), 0, A - 1); };
  const aim = () => hold ? N : touch || menu ? sticky(x(N, 0, A - 1)) : less.matches ? Math.round(N) : gs >= 0 ? gs : want();
  const pass = n => { gs = Math.round(n); came = ask = 0; };
  const look = () => { const y = scrollY; if (Math.abs(y - y0) > .5) { dir = Math.sign(y - y0); y0 = y; moved = performance.now(); } N = toN(y); };
  function gate(t) {
    if (hold || menu) return; if (gs < 0) gs = want(); if (touch) { byHand = true; gs = want(); came = ask = 0; return; }
    const to = want(), d = Math.sign(to - gs);
    /* 手還在滾、快到這一站了，而且要去的在更前面：直接接到下一站，速度不會掉下來 */
    if (d && !byHand && t - moved < 130 && d === dir && (gs - M) * d < .36 && (gs - M) * d > -.2) { gs += d; came = ask = 0; return; }
    if (!came && Math.abs(M - gs) < p.near) came = t;
    if (d && !came && (gs - M) * d < 0) { gs = d > 0 ? Math.ceil(M) : Math.floor(M); ask = 0; return; }        // 回頭
    if (d && came && moved > came + 34 && !byHand) ask = d;
    if (ask && came && t - came >= p.dwell) { gs = x(gs + ask, 0, A - 1); came = ask = 0; }
    if (byHand && Math.abs(N - gs) > .3 && (N - gs) * dir > 0) { scrollTo(0, on(gs)); y0 = scrollY; N = toN(y0); }   // 手機的慣性跑過頭就收回來
  }
  function settle(t) { if (touch || menu || hold || ask || less.matches || t - moved < p.calm) return; const a = Math.round(aim()); if (Math.abs(on(a) - scrollY) < 2) return; const d = dir; scrollTo(0, on(a)); y0 = scrollY; dir = d; }
  const jump = n => { N = M = n; pass(n); U = 0; scrollTo(0, on(n)); y0 = scrollY; };
  function go(n) { n = x(Math.round(n), 0, A - 1); if (flat) return S[n].e.scrollIntoView(); if (less.matches || Math.abs(n - M) < .01) { jump(n); return wake(); } N = n; pass(n); hold = false; scrollTo(0, on(n)); y0 = scrollY; moved = performance.now(); wake(); }
  const find = hash => Math.max(0, S.findIndex(s => "#" + s.id === hash));

  /* ---------- 字和卡片：一行一行從遮罩裡升起；走過去就往旁邊退開。透明度要寫在毛玻璃自己身上（寫在外層，瀏覽器就不會模糊後面） ---------- */
  function words(s) {
    const e = M - s.i, first = !s.i, i = first ? 1 : s.mid ? w(-.42, -.14, e) : w(-.34, -.05, e), o = s.last ? 0 : w(p.rest, first ? .22 : .19, e), live = i > .001 && o < .999, key = live ? i.toFixed(3) + o.toFixed(3) : "";
    if (s.key === key || s.held && performance.now() < s.held && live) return; s.held = 0; s.key = key; const c = s.e.classList; c.toggle("is-on", live);
    const ok = live && i > .9 && o < .3; if (ok !== s.ok) { s.ok = ok; c.toggle("is-live", ok); s.way.inert = !ok; if (s.kit) s.kit.inert = !ok; } if (!live) return;
    const v = o * o * (3 - 2 * o), d = s.mid ? 0 : -s.r, tall = h / f < 1, full = i > .999 && o < .001, off = (1 - w(.1, .86, o)).toFixed(3);
    s.way.style.transform = full ? "none" : `translate3d(${(d * (tall ? 0 : .10) * v * h).toFixed(1)}px,${((1 - i) * .035 * f - (s.mid ? -.05 : tall ? -.02 : 0) * v * f).toFixed(1)}px,${(-260 * (1 - i) + 330 * v).toFixed(1)}px) rotateY(${(d * (tall ? 0 : 1) * (9 * (1 - i) - 10 * v)).toFixed(2)}deg)`; s.way.style.opacity = off;
    s.L.forEach((l, n) => { const q = x((i - n * .055) / (1 - (s.L.length - 1) * .055 - .02)), g = 1 - Math.pow(1 - q, 2.2); l.style.transform = g > .998 ? "none" : `translate3d(0,${(112 * (1 - g)).toFixed(2)}%,0)`; l.style.opacity = w(0, .5, q).toFixed(3); });
    if (s.go) s.go.style.opacity = w(.62, .98, i).toFixed(3); if (s.veil) s.veil.style.opacity = (w(.1, .9, i) * (1 - o)).toFixed(3);
    if (s.kit) { const q = w(.30, 1, i); s.face.style.opacity = (q * (1 - w(.05, .7, o))).toFixed(3); s.kit.style.transform = full ? "none" : `translate3d(${(-d * (tall ? 0 : .05) * v * h).toFixed(1)}px,${((1 - q) * .05 * f - v * .03 * f).toFixed(1)}px,0)`; s.cells.forEach((l, n) => { const g = x((i - .34 - n * .05) / .36); l.style.opacity = (1 - Math.pow(1 - g, 2.2)).toFixed(3); }); }
  }
  const lift = (s, v) => { s.way.classList.remove("drop"); s.way.classList.toggle("lift", v); s.kit?.classList.toggle("lift", v); };
  function drop(s) {     // 進場
    S.forEach(a => lift(a, false)); if (less.matches) return; const c = s.way.classList; s.L.forEach(l => { l.style.transform = "translate3d(0,112%,0)"; l.style.opacity = 0; }); if (s.go) s.go.style.opacity = 0; s.way.offsetWidth; c.add("drop"); s.key = "?"; s.held = performance.now() + 1500; s.L.forEach(l => { l.style.transform = "none"; l.style.opacity = 1; }); if (s.go) s.go.style.opacity = 1; if (s.veil) s.veil.style.opacity = 1; setTimeout(() => { c.remove("drop"); wake(); }, 1500);
  }

  /* ---------- 每一格 ---------- */
  const paint = () => { scene.draw(M, mt); };
  const next = () => { if (!id && ready && !doc.hidden && !menu && !lost) id = requestAnimationFrame(tick); }, wake = () => { woke = performance.now(); if (pace < .05) pace = .05; next(); };
  function tick(t) {
    id = 0; look(); gate(t); const c = aim(), busy = Math.abs(c - M) > 2e-4 || Math.abs(U) > .001, r = t - was;
    /* 停著的時候海和雲很慢，一秒 60 格就夠；4 秒沒有動作降到 28 格，40 秒後停下來 */
    if (!busy && was && r < (t - woke > p.idle ? 34 : 15)) return next();
    const a = was ? Math.min(.034, r / 1e3) : .016; if (was && busy && r < 200) dts.push(r); was = t; if (!less.matches) { pace += ((t - woke > p.rest0 ? 0 : 1) - pace) * (1 - Math.exp(-a * 1.6)); mt += a * pace; } if (!busy && dts.length > 90) judge(); settle(t);
    if (less.matches) { const q = Math.round(N); if (q !== Math.round(M)) fade(() => { M = q; }); M = q; U = 0; }
    else { const m = p.follow, d = a / 2; for (let n = 0; n < 2; n++) { const C = c - M, D = (p.top + 1.2 * Math.max(0, Math.abs(C) - 1)) / slow(M + C * .12); let P = C * m * m - 2 * m * U; if (P * C > 0) P = x(P, -p.push, p.push); U = x(U + P * d, -D, D); M += U * d; } if (Math.abs(c - M) < 5e-5 && Math.abs(U) < 1e-4) { M = c; U = 0; } M = x(M, 0, A - 1); }
    const i = x(Math.round(M), 0, A - 1); if (i !== at) { if (at >= 0) say.textContent = S[i].e.getAttribute("aria-label"); at = i; }
    S.forEach(words); ui?.flow(M); paint(); if (!busy && (less.matches || pace < .004 && t - woke > p.rest0)) { was = 0; return; } next();
  }
  /* 太重就降一點解析度；降了沒有比較順就還原 */
  let last = 0; function judge() { const q = dts.splice(0).sort((a, b) => a - b), m = q[q.length >> 1]; if (last && m > last * .9) { k /= .82; last = -1; return fit(); } if (last >= 0 && m > 24 && px > .8 && k > .5) { last = m; k *= .82; fit(); } else if (last > 0) last = 0; }
  function fade(go) { const e = cv.cloneNode(); e.removeAttribute("id"); e.className = "was"; if (ready) { paint(); e.getContext("2d").drawImage(cv, 0, 0); } cv.after(e); go(); e.animate({ opacity: [1, 0] }, { duration: 250, easing: "ease-in-out", fill: "forwards" }).finished.then(() => e.remove()); }

  /* ---------- 操作 ---------- */
  addEventListener("wheel", () => { byHand = false; wake(); }, { passive: true }); addEventListener("scroll", () => { moved = performance.now(); look(); wake(); }, { passive: true });
  addEventListener("touchstart", () => { touch = true; wake(); }, { passive: true }); addEventListener("touchmove", wake, { passive: true }); for (const n of ["touchend", "touchcancel"]) addEventListener(n, e => { if (!e.touches.length) { touch = false; moved = performance.now(); wake(); } }, { passive: true });
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") wake(); }, { passive: true });
  addEventListener("keydown", e => {
    if (e.altKey || e.ctrlKey || e.metaKey || menu || flat || e.target.closest?.("input,textarea,select") || e.key === " " && e.target.closest?.("a,button,label")) return;
    const n = ["ArrowDown", "PageDown", "ArrowRight"].includes(e.key) || e.key === " " && !e.shiftKey ? 1 : ["ArrowUp", "PageUp", "ArrowLeft", " "].includes(e.key) ? -1 : 0; byHand = false;
    if (n) go(Math.round(N) + n); else if (e.key === "Home") go(0); else if (e.key === "End") go(A - 1); else return; e.preventDefault();
  });
  doc.addEventListener("click", e => { const a = e.target.closest?.("a[href^='#'][data-stop]"); if (a && !flat) { e.preventDefault(); go(find(a.hash)); } });
  addEventListener("hashchange", () => location.hash && go(find(location.hash)));
  addEventListener("ui-hold", () => { menu = true; }); addEventListener("ui-free", () => { menu = false; was = 0; wake(); });
  doc.addEventListener("visibilitychange", () => { was = 0; if (!doc.hidden) wake(); });
  let rs = 0, wid = innerWidth; addEventListener("resize", () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => { if (flat || innerWidth === wid && matchMedia("(pointer: coarse)").matches && cv.offsetHeight === f) return; wid = innerWidth; const n = gs >= 0 ? gs : Math.round(N); fit(); scrollTo(0, on(n)); y0 = scrollY; N = n; if (ready) paint(); wake(); }); });
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; root.classList.remove("gl-on"); }); cv.addEventListener("webglcontextrestored", () => location.reload());

  /* ---------- 進場、退場（turn/turn.js 會來叫） ---------- */
  const enter = soft => { if (shown) return; shown = true; if (!less.matches) drop(S[Math.max(0, at)] || S[0]); wake(); const n = soft && !less.matches && W.__TURN__?.zoom ? W.__TURN__.zoom() : 1; if (n > 1.0004) for (const e of [cv, plate]) e?.animate([{ transform: `scale(${n})` }, { transform: "none" }], { duration: 900, easing: "cubic-bezier(.3,.5,.5,1)" }); };
  W.__TURN_PAGE__ = { water: true, zoom: true, leave() { S.forEach(s => lift(s, true)); shown = false; return nap(less.matches ? 60 : 320); }, enter, snap() { if (!ready || lost) return null; paint(); return cv; } };
  addEventListener("pageshow", e => { if (e.persisted) { S.forEach(s => lift(s, false)); shown = false; enter(); } });
  W.__PAGE__ = { S, K: p, n: A, get u() { return N; }, get z() { return M; }, get i() { return at; }, get px() { return px; }, get scene() { return scene; }, go, goto: h => go(find(h)), jump: n => { jump(n); wake(); }, at: n => { N = M = n; pass(n); U = 0; hold = true; scrollTo(0, on(n)); wake(); }, free: () => { hold = false; wake(); }, time: v => { if (v != null) mt = v; return mt; }, shut() { } };

  /* ---------- 開始 ---------- */
  const LOAD = W.__LOAD__?.up ? W.__LOAD__ : null;
  function plain(why) { console.warn("沒有 WebGL，改成一般的頁面：", String(why)); flat = true; root.classList.remove("js", "gl-on"); S.forEach(s => { s.way.inert = false; if (s.kit) s.kit.inert = false; }); W.__LOAD__?.done(); }
  history.scrollRestoration = "manual"; fit(); S.forEach(s => { s.way.inert = true; if (s.kit) s.kit.inert = true; });
  const K = W.__TURN_IN__; if (K?.u && K.z && !less.matches && !location.hash && W.__TURN__) for (const [n, o] of K.z) for (const e of [cv, plate]) { const a = e?.animate(n, o); if (a) { a.startTime = performance.now() - (Date.now() - K.c); a.onfinish = () => a.cancel(); } }      // 接著上一頁那張圖繼續推近
  words(S[0]); const key = "go:" + root.dataset.go, nav = performance.getEntriesByType("navigation")[0]?.type; let back = 0; try { back = (nav === "reload" || nav === "back_forward") && +sessionStorage.getItem(key) || 0; } catch { } addEventListener("pagehide", () => { try { sessionStorage.setItem(key, N.toFixed(3)); } catch { } });
  const start = back ? Math.round(x(back, 0, A - 1)) : location.hash ? find(location.hash) : 0;
  try { gl = cv.getContext("webgl2", { antialias: aa && (W.devicePixelRatio || 1) < 1.6, depth: aa, alpha: false, stencil: false, powerPreference: "high-performance" }); if (!gl) throw "none"; } catch (e) { return plain(e); }
  try {
    fit(); scene = await make(gl, { phone, n: A, step: v => LOAD?.step(.06 + .6 * v) }); fit(); jump(start); ready = true; S.forEach(words); paint(); await frame(); await frame();
    /* 圓環還在的時候先把整條路走一遍：每一站第一次畫的停頓都在這裡用掉 */
    if (LOAD) { const Q = [0, .05, .1]; for (let i = 1; i < A; i++) Q.push(i - .55, i - .3, i - .23, i - .14, i - .06, i, ...(i < A - 1 ? [i + .1] : [])); const n = Q.length - 1, t0 = performance.now(); hold = true; for (let i = 0; i <= n && performance.now() - t0 < 2600; i++) { N = M = Q[i]; S.forEach(words); paint(); await frame(); LOAD.step(.68 + .28 * i / n); } hold = false; jump(start); S.forEach(words); paint(); await frame(); await frame(); } else if (K) await W.__TURN__?.calm?.();
    W.__READY__ = true; root.classList.add("gl-on"); LOAD || K && W.__TURN__ ? wake() : enter();
  } catch (e) { return plain(e.stack || e); }
  if (LOAD) LOAD.done(); else if (K) W.__TURN__ ? W.__TURN__.ready() : ["turn-still", "turn-title"].forEach(a => doc.getElementById(a)?.remove());
}
