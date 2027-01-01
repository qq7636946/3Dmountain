/* 內頁的載入圓環（2027-01-01）：關於我們、投資項目、最新消息、文章頁共用，樣子和首頁的圓環同一組數字。
   這一頁的第一張圖上面轉一圈進度；3D、貼圖、晚一點才用到的東西全部在圖的後面準備好、試畫過一輪，
   走到 100 才從圓環中間打開水面（turn/turn.js 的 unveil）。打開的時候頁面已經可以滑，不會先停住。
   換頁過來：圖就是上一頁水裡那一張，接著慢慢推近。直接打開、重新整理：同一張圖從深藍裡浮出來。
   頁面要寫的：<head> 裡接圖那一小段的後面放 <script src="turn/load.js">（不要 defer）；準備到哪裡叫 __LOAD__.step(0–1)；全部好了叫 __LOAD__.done()。
   一直沒有叫 done，T.most 之後自己打開。?load=0 ＝ 不要圓環。 */
(function (w, d) {
  "use strict";
  var h = d.documentElement; if (/[?&]load=0(&|$)/.test(location.search) || !h.hasAttribute("data-page-turn")) return;
  var T = { least: 650, most: 14000 }, raf = w.requestAnimationFrame.bind(w), now = function () { return performance.now(); }, t0 = now(), L, img, came = w.__TURN_IN__, num, ring, v = 0, to = .06, shown = -1, was = 0, at = t0, full = [], freed = false, over = false;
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
  h.appendChild(css);
  var C = function (k, r, n) { return '<circle class="' + k + '" cx="150" cy="150" r="' + r + '"' + (n ? ' pathLength="' + n + '"' : "") + "/>"; };
  L = d.createElement("div"); L.id = "turn-load";
  L.innerHTML = '<div class="tl-dial" role="status" aria-label="載入中"><svg viewBox="0 0 300 300" aria-hidden="true"><mask id="tlGo" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300">' + C("go", 141, 100) + "</mask>" + C("in", 112) + C("tr", 131) + C("tk", 142, 120) + C("tq", 144, 4) + '<g mask="url(#tlGo)">' + C("tk on", 142, 120) + C("tq on", 144, 4) + '</g></svg><i class="arc"></i><i class="head"></i><i class="dot"></i><i class="dot is-b"></i><p aria-hidden="true"><b>0</b><small>%</small></p></div>';
  ring = L.firstChild; num = L.querySelector("b");
  /* 第一張圖：換頁過來的就是手上那一張；直接打開的照 <html> 上寫的去拿，解開了才浮出來 */
  img = d.getElementById("turn-still");
  if (!img) { img = new Image; img.alt = ""; img.decoding = "async"; img.className = "is-wait"; var p = (w.innerWidth < w.innerHeight * .8 && h.getAttribute("data-turn-pic-m")) || h.getAttribute("data-turn-pic"); if (p) { img.src = p; img.decode().then(function () { img.className = ""; }, function () { }); } } else img.id = "";
  L.insertBefore(img, ring); h.appendChild(L);
  /* 圖裡有水滴的頁面：圓環套在那顆水滴上（<html data-load-at="橫 直 圖的寬高比">，手機的圖 data-load-at-m），水面也就從水滴打開 */
  function place() {
    var W = L.clientWidth, H = L.clientHeight, a = ((W < H * .8 && h.getAttribute("data-load-at-m")) || h.getAttribute("data-load-at") || "").split(" ").map(Number); if (a.length < 3) return;
    var t = Math.max(W, H * a[2]), r = ring.offsetWidth / 2 + 12, x = W / 2 + (a[0] - .5) * t, y = H / 2 + (a[1] - .5) * t / a[2]; ring.style.left = Math.min(W - r, Math.max(r, x)) + "px"; ring.style.top = Math.min(H - r, Math.max(r, y)) + "px";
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
    up: true, el: L, img: img, dial: ring, asked: false, tune: T,
    step: function (k) { if (k > to) { to = k; at = now(); } },
    /* 圓環走滿 */
    full: function () { A.step(1); return new Promise(function (r) { full.push(r); setTimeout(r, 1500); }); },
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
