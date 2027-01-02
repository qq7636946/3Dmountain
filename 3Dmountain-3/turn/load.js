/* 無縫換頁（2027-01-02）：<html data-turn-seamless> 的頁面，換頁過來的不放圓環：第一張圖繼續推近、字先進來，3D 在圖的後面準備好就化開；T.patience 之後還沒好，圓環才浮出來。
   直接打開、重新整理照舊有圓環；沒寫 data-turn-seamless 的頁面完全照舊。?load=ring ＝ 換頁過來也要圓環 */
/* 內頁的載入圓環（2027-01-01）：關於我們、投資項目、最新消息、文章頁共用，樣子和首頁的圓環同一組數字。
   這一頁的第一張圖上面轉一圈進度；3D、貼圖、晚一點才用到的東西全部在圖的後面準備好、試畫過一輪，
   走到 100 才從圓環中間打開水面（turn/turn.js 的 unveil）。打開的時候頁面已經可以滑，不會先停住。
   換頁過來：圖就是上一頁水裡那一張，接著慢慢推近。直接打開、重新整理：同一張圖從深藍裡浮出來。
   頁面要寫的：<head> 裡接圖那一小段的後面放 <script src="turn/load.js">（不要 defer）；準備到哪裡叫 __LOAD__.step(0–1)；全部好了叫 __LOAD__.done()。
   一直沒有叫 done，T.most 之後自己打開。?load=0 ＝ 不要圓環。 */
(function (w, d) {
  "use strict";
  var h = d.documentElement; if (/[?&]load=0(&|$)/.test(location.search) || !h.hasAttribute("data-page-turn")) return;
  var T = { least: 650, most: 14000, patience: 2000 }, raf = w.requestAnimationFrame.bind(w), now = function () { return performance.now(); }, t0 = now(), L, img, came = w.__TURN_IN__, quiet = !!came && h.hasAttribute("data-turn-seamless") && location.hash.length < 2 && !/[?&]load=ring(&|$)/.test(location.search), late = false, num, ring, v = 0, to = .06, shown = -1, was = 0, at = t0, full = [], freed = false, over = false;
  var css = d.createElement("style"); css.textContent =
    "#loader{display:none!important}" +      /* 最新消息原本自己的載入畫面 */
    "#turn-load{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;z-index:2147483645;overflow:hidden;touch-action:none;opacity:.997;color:#f4f9fc;background:radial-gradient(70% 55% at 50% 0%,rgb(120 170 210/.14),rgb(120 170 210/0) 70%),radial-gradient(120% 95% at 50% 42%,rgb(24 54 79),rgb(16 42 66) 46%,rgb(10 28 47))}" +      /* .997：全不透明的話瀏覽器會跳過底下那一頁，打開的時候才畫就會頓 */
    "#turn-load>img{position:absolute!important;z-index:auto!important;left:0;top:0;width:100%!important;height:100%!important;max-width:none;margin:0;object-fit:cover;transition:opacity .45s linear}#turn-load>img.is-wait{opacity:0}" +
    "#turn-load .tl-dial{--p:0;--d:300px;position:absolute;left:50%;top:50vh;top:50svh;width:var(--d);height:var(--d);margin:calc(var(--d)/-2);display:grid;place-items:center;will-change:transform,opacity}" +
    "#turn-load .tl-dial:before{content:'';position:absolute;inset:-34%;border-radius:50%;background:radial-gradient(closest-side,rgb(9 30 50/.5),rgb(9 30 50/.34) 52%,rgb(9 30 50/0))}" +      /* 圖有亮有暗（山谷、海面），圓環後面墊一層柔柔的深藍，才看得清楚 */
    "#turn-load svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);fill:none;stroke-linecap:butt}" +
    "#turn-load .in{stroke:rgb(206 230 246/.2);stroke-width:1}#turn-load .tr{stroke:rgb(176 212 236/.2);stroke-width:4}#turn-load .tk{stroke:rgb(206 230 246/.3);stroke-width:10;stroke-dasharray:.15 .85;stroke-dashoffset:.075}#turn-load .tq{stroke:rgb(206 230 246/.46);stroke-width:14;stroke-dasharray:.005 .995;stroke-dashoffset:.0025}#turn-load .on{stroke:#c3e8ff}#turn-load .go{stroke:#fff;stroke-width:24;stroke-dasharray:100;stroke-dashoffset:calc((100 - var(--p))*1px)}" +
    "#turn-load i{position:absolute;border-radius:50%}#turn-load .arc{inset:calc(var(--d)*.0567);background:conic-gradient(#1c7fd6,#55abea calc(var(--p)*.45%),#c3e6fb calc(var(--p)*.85%),#fff calc(var(--p)*1%),transparent 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 4.4px),#000 calc(100% - 3.8px),#000 calc(100% - .4px),transparent);mask:radial-gradient(farthest-side,transparent calc(100% - 4.4px),#000 calc(100% - 3.8px),#000 calc(100% - .4px),transparent)}" +
    "#turn-load .head,#turn-load .dot{left:50%;background:#fff}#turn-load .head{width:4px;height:4px;margin-left:-2px;top:calc(var(--d)*.0567);transform-origin:50% calc(var(--d)*.4433);transform:rotate(calc(var(--p)*3.6deg));box-shadow:0 0 9px 1px rgb(196 234 255/.75)}" +
    "#turn-load .dot{width:5px;height:5px;margin-left:-2.5px;top:calc(var(--d)*.1267 - 2.5px);transform-origin:50% calc(var(--d)*.3733 + 2.5px);background:#a9dcff;box-shadow:0 0 8px rgb(150 214 255/.8);will-change:transform}#turn-load .is-b{width:4px;height:4px;margin-left:-2px;top:calc(var(--d)*.1267 - 2px);transform-origin:50% calc(var(--d)*.3733 + 2px);opacity:.7}" +
    "#turn-load p{position:relative;margin:0;display:flex;align-items:baseline;gap:2px;font:300 38px/1 'DM Sans',system-ui,sans-serif;letter-spacing:-.02em;font-variant-numeric:tabular-nums;transition:opacity .18s linear}#turn-load p b{font-weight:300}#turn-load p small{position:absolute;left:100%;bottom:5px;margin-left:3px;font-size:14px;line-height:1;letter-spacing:0;opacity:.7}#turn-load.is-open p{opacity:0}#turn-load.is-open{background:none;opacity:1;pointer-events:none}" +
    "@media (max-width:760px),(max-height:480px){#turn-load .tl-dial{--d:min(244px,62vh)}}";
  if (quiet) { h.classList.add("is-quiet"); css.textContent += "#turn-load.is-quiet{background:none;opacity:0;touch-action:none;transition:opacity .5s linear}#turn-load.is-quiet.is-late{opacity:1}#turn-load.is-quiet .tl-dial{--d:min(236px,58vh)}"; } else h.classList.add("is-all");
  h.appendChild(css);
  var C = function (k, r, n) { return '<circle class="' + k + '" cx="150" cy="150" r="' + r + '"' + (n ? ' pathLength="' + n + '"' : "") + "/>"; };
  L = d.createElement("div"); L.id = "turn-load"; if (quiet) L.className = "is-quiet";
  L.innerHTML = '<div class="tl-dial" role="status" aria-label="載入中"><svg viewBox="0 0 300 300" aria-hidden="true"><mask id="tlGo" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300">' + C("go", 141, 100) + "</mask>" + C("in", 112) + C("tr", 131) + C("tk", 142, 120) + C("tq", 144, 4) + '<g mask="url(#tlGo)">' + C("tk on", 142, 120) + C("tq on", 144, 4) + '</g></svg><i class="arc"></i><i class="head"></i><i class="dot"></i><i class="dot is-b"></i><p aria-hidden="true"><b>0</b><small>%</small></p></div>';
  ring = L.firstChild; num = L.querySelector("b");
  /* 第一張圖：換頁過來的就是手上那一張；直接打開的照 <html> 上寫的去拿，解開了才浮出來 */
  img = d.getElementById("turn-still"); var H = came && came.host, WA = quiet && w.__WATER__ || null, pic1 = came && { src: came.u, move: came.move, own: 1, fl: came.fl };
  if (H && !WA) WA = w.__WATER__;
  if (H) { var LA = WA.layer, go1 = new Promise(function (r) { came.push ? r(came.push) : H.run = r; }); img = LA.host; Promise.all([LA.pic(pic1), go1]).then(function (v) { LA.size(); var on = LA.run({ src: pic1.src, push: v[1] }); LA.show(1); img.style.opacity = .997; on("seen").then(H.painted); }); }
  else   if (!img) { img = new Image; img.alt = ""; img.decoding = "async"; img.className = "is-wait"; var p = (w.innerWidth < w.innerHeight * .8 && h.getAttribute("data-turn-pic-m")) || h.getAttribute("data-turn-pic"); if (p) { img.src = p; img.decode().then(function () { img.className = ""; }, function () { }); } } else if (quiet) { img.style.zIndex = 1; img.style.opacity = .997; }      /* 無縫：圖留在字的底下、3D 的上面。.997：全不透明的話瀏覽器會略過底下的 3D，化開那一格才第一次畫，會頓 0.1 秒 */ else img.id = "";
  if (!quiet) L.insertBefore(img, ring); h.appendChild(L);
  /* 推近從這一頁真的畫出第一格才開始算：瀏覽器換頁停多久都不會往前跳（2027-01-02）。r ＝ 上一頁也是這一套（暫存裡的舊程式沒有寫，照舊） */
  if (came && came.r && came.z && !H) raf(function () { came.c = Date.now(); [img, glow].forEach(function (e) { if (e) e.getAnimations().forEach(function (a) { a.startTime = now(); }); }); });
  if (quiet) Promise.resolve(H && H.gate).then(function () { setTimeout(function () { if (over || A.asked || A.rested) return; late = true; L.classList.add("is-late"); }, T.patience); });
  /* 圖裡有水滴的頁面：圓環套在那顆水滴上（<html data-load-at="橫 直 圖的寬高比">，手機的圖 data-load-at-m），水面也就從水滴打開 */
  function place() {
    var W = L.clientWidth, H = L.clientHeight, a = ((W < H * .8 && h.getAttribute("data-load-at-m")) || h.getAttribute("data-load-at") || "").split(" ").map(Number); if (a.length < 3) return;
    var t = Math.max(W, H * a[2]), r = ring.offsetWidth / 2 + 12, x = W / 2 + (a[0] - .5) * t, y = H / 2 + (a[1] - .5) * t / a[2]; ring.style.left = Math.min(W - r, Math.max(r, x)) + "px"; ring.style.top = Math.min(H - r, Math.max(r, y)) + "px";
  }
  /* 無縫：3D 還沒好之前，水面的光先在圖上晃（<html data-turn-glow="水面到畫面的幾成"；river ＝ 山谷左下的河、all ＝ 整片都是海>，沒寫就沒有） */
  var glow = null; if (quiet && !H && WA && WA.apart && came.move && !w.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var LB = WA.layer, sc = /scale\(([\d.]+)/.exec(came.z && came.z[0][0][0].transform || ""), ez = came.z && /cubic-bezier\(([^)]*)/.exec(came.z[0][1].easing || ""); img.after(LB.host);
    LB.pic(pic1).then(function (ok) { if (!ok || over) return; LB.size(); var on = LB.run({ src: pic1.src, ramp: 420, push: sc && ez ? { c: came.c, from: +sc[1], to: 1, ms: came.z[0][1].duration, ease: ez[1].split(",").map(Number) } : null }); on("seen").then(function () { if (over) return; LB.show(1); LB.host.style.opacity = .997; A.flow = LB.host; raf(function () { raf(function () { img.style.visibility = "hidden"; }); }); }); });
  } else if (quiet && !H && h.hasAttribute("data-turn-glow") && !w.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var kind = h.getAttribute("data-turn-glow"), deep = +kind * 100, mask = kind === "river" ? "radial-gradient(46% 24% at 22% 88%,#000 30%,transparent)" : kind === "all" ? "none" : "linear-gradient(#000 " + deep * .55 + "%,transparent " + deep + "%)", g = d.createElement("div"); glow = d.createElement("div");
    glow.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;z-index:1;overflow:hidden;pointer-events:none"; g.style.cssText = "position:absolute;inset:0;background:url(\"" + img.src + "\") center/cover;-webkit-mask:" + mask + ";mask:" + mask;
    glow.appendChild(g); img.after(glow); if (w.__TURN_PUSH__) w.__TURN_PUSH__(glow);
    g.animate([{ transform: "translate3d(0,0,0) scale(1)" }, { transform: "translate3d(1.5%,.5%,0) scale(1.035,1.05)" }, { transform: "translate3d(-1.3%,.2%,0) scale(1.045,1.02)" }, { transform: "translate3d(0,0,0) scale(1)" }], { duration: 5200, iterations: Infinity, easing: "ease-in-out" }); g.animate([{ opacity: 0 }, { opacity: kind === "river" ? .3 : .5 }], { duration: 420, fill: "both", easing: "ease-out" });
  }
  place(); w.addEventListener("resize", place);
  /* 浮出來、兩顆小點繞圈：用程式播，不寫在 CSS 裡（頁面在後面預演時會整頁關掉再打開動畫，寫在 CSS 的會重播一次） */
  ring.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, fill: "backwards" }); if (!w.matchMedia("(prefers-reduced-motion: reduce)").matches) L.querySelectorAll(".dot").forEach(function (e, i) { e.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: i ? 15000 : 9000, iterations: Infinity, iterationStart: i ? .47 : 0 }); });
  /* 進度：追著目標走，等的時候也慢慢往前一點點，不會停在同一個數字 */
  (function tick(t) { if (over) return; var dt = Math.min(.1, (t - was) / 1000 || 0); was = t; var goal = to >= 1 ? 1 : Math.min(.96, to + .07 * (1 - Math.exp(-(t - at) / 2500))); v += (goal - v) * (1 - Math.exp(-dt * (to >= 1 ? 20 : 4.5))); if (goal - v < .004) v = goal; var n = Math.round(v * 100); if (n !== shown) { shown = n; num.textContent = n; ring.style.setProperty("--p", n); } if (v >= 1 && t - t0 > T.least) { full.splice(0).forEach(function (f) { f(); }); return; } raf(tick); })(t0);
  /* 圓環還在的時候，滾輪、手指、鍵盤先不送進頁面：打開那一刻停在開頭，不會跳到別的地方 */
  var stop = function (e) { if (freed || !e.isTrusted) return; if (e.type === "keydown" && (e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key))) return; e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }, KINDS = ["wheel", "touchstart", "touchmove", "touchend", "pointerdown", "mousedown", "keydown", "click"];
  KINDS.forEach(function (k) { w.addEventListener(k, stop, { capture: true, passive: false }); });
  var A = w.__LOAD__ = {
    up: true, quiet: quiet, hosted: !!H, flow: null, get late() { return late; }, el: L, img: img, glow: glow, dial: ring, asked: false, tune: T,
    step: function (k) { if (k > to) { to = k; at = now(); } },
    /* 無縫：字和按鈕已經可以用了，圖留著（背景的海還在後面準備）。圓環不再出現，輸入放開 */
    rested: false, rest: function () { A.rested = true; A.free(); },
    /* 圓環走滿 */
    full: function () { if (quiet && !late) return Promise.resolve(); A.step(1); return new Promise(function (r) { full.push(r); setTimeout(r, 1500); }); },
    /* 可以滑了 */
    free: function () { if (freed) return; freed = true; A.up = false; KINDS.forEach(function (k) { w.removeEventListener(k, stop, { capture: true }); }); },
    /* 這一頁全部準備好了 */
    done: function () { if (A.asked) return; A.asked = true; if (w.__TURN__) w.__TURN__.ready(); },
    gone: function () { over = true; w.removeEventListener("resize", place); A.free(); L.remove(); css.textContent = "#loader{display:none!important}"; }
  };
  setTimeout(function () { A.done(); }, T.most);
  /* turn.js 沒載到：自己淡出 */
  w.addEventListener("load", function () { setTimeout(function f() { if (w.__TURN__) return; if (!A.asked) return setTimeout(f, 200); A.full().then(function () { A.free(); L.style.transition = "opacity .5s linear"; L.style.opacity = 0; setTimeout(A.gone, 560); }); }, 1200); });
})(window, document);
