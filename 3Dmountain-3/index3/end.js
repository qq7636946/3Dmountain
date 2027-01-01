/* index3 自己的一份（2026-12-29）：雲早一點進來（p 1.86 就看得到），地球沒備好就停在最新消息、雲繼續飄，不會停在一片白。
   從 index-v5-live-card/end.js 來，原本是 index-v4/end/end.js：換成自己的地球（earth.js，加光加雲），雲散開到地球停好放慢 */
/* 結尾：最新消息四周的雲 → 蓋滿、散開 → 地球 → 我們的理念 → 頁尾（2026-12-26）
   沒有第二張畫布，也沒有第二個迴圈：全部畫在 #land 上，捲動也是同一套。
   E.k 0–1：雲飛進來多少（跟著 p 1.88–2）；E.t 0–1：雲蓋滿到地球停好（自己走 3.7 秒，中途反方向會掉頭）；E.y：往下捲了多少（前面 hold() 只轉地球，後面才是頁面） */
import * as THREE from "three";
import { clamp, ss, near } from "../index-v4/core/road.js";
import { createClouds, filmP, CUT } from "../index-v4/end/clouds.js";
import { createEarth, ORBIT } from "./earth.js?v=orbit-2";
import { createPrinciples } from "../index-v4/end/principles.js";
import { HTML } from "../index-v4/end/page.js?v=menu-1";
const GO = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';   /* 全站按鈕同一個箭頭 */
/* 地球標題下面的按鈕（2026-12-30）。內頁做好以後，把網址填進 href 就會連過去，例如 href: "global.html" */
const MORE = { text: "查看全球布局", href: "" };
const SEC = 3.7, GLIDE = 10.8;
let T_CUT = 0; for (let a = 0, b = 1, i = 0; i < 24; i++) { T_CUT = (a + b) / 2; filmP(T_CUT) < CUT ? a = T_CUT : b = T_CUT; }

export function createEnd({ renderer, tier, phone, still, app, newsBox, hurry }) {
  const root = document.createElement("section"); root.id = "end"; root.className = "v4"; root.setAttribute("aria-label", "全球布局、理念與聯絡資訊"); root.inert = true; root.innerHTML = HTML; document.getElementById("story").after(root);
  if (document.fonts?.check?.('400 16px "Noto Sans TC"', "恒")) for (const n of root.querySelectorAll(".en-words, .en-chapter")) n.classList.add("is-tc");   /* 字型已經到了：一開始就用對的字，不用排兩次（2026-12-30）*/
  { const a = document.createElement("a"); a.className = "en-go v4-pill is-go"; a.innerHTML = MORE.text + GO; if (MORE.href) a.href = MORE.href; else { a.setAttribute("role", "link"); a.setAttribute("aria-disabled", "true"); } root.querySelector(".en-words").append(a); root.querySelector(".en-talk > span").innerHTML = GO; }
  const credit = root.querySelector(".en-credit a");
  if (credit) {
    credit.href = "https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/";
    credit.textContent = "Earth imagery · NASA Earth Observatory / Blue Marble Next Generation";
  }
  const page = root.querySelector(".en-page"), E = { t: 0, to: 0, v: 0, boost: 1, y: 0, target: 0, vy: 0, max: 1, P: 0, ready: false, landed: 0 }; const earthPins = root.querySelector(".en-pins"); let W = 1, H = 1, blocks = [], key = "", shown = false, ok = false, title = null; const tb = [0, 0, 0, 0], titleBox = () => title && (tb[0] = title[0], tb[1] = title[1] - pageY(), tb[2] = title[2], tb[3] = title[3] - pageY(), tb);
  const clouds = createClouds({ renderer, still, phone }), earth = createEarth({ renderer, pins: root.querySelector(".en-pins"), tier, phone, still }), back = createPrinciples({ renderer, page, still, phone });

  /* 頁尾的按鈕 */
  root.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.go) app.jump(b.dataset.go); else if (b.classList.contains("en-credits")) { const c = b.nextElementSibling.nextElementSibling; c.hidden = !c.hidden; b.setAttribute("aria-expanded", String(!c.hidden)); } });
  root.addEventListener("focusin", e => { const r = e.target.getBoundingClientRect(); if (r.top < 80 || r.bottom > H - 20) E.target = clamp(E.y + r.top - H * .5, 0, E.max); }); root.addEventListener("scroll", () => { root.scrollTop = 0; });

  /* 先捲 hold() 這麼長：頁面不動，地球跟著滾輪轉到定位；再往下捲，頁面才開始走（長度讓轉的速度和後面一樣） */
  const orbit = () => W < H ? ORBIT.tall : ORBIT.wide;
  const hold = () => H * orbit().screens, pageY = () => {
    const delta=E.y-hold(), span=H*.16;
    if(delta<=0) return 0;
    if(delta>=span) return delta;
    const t=delta/span;
    return delta*t*(2-t);
  }, turned = () => clamp(E.y / hold());

  /* 量版面：只在大小變了、字型到齊的時候量一次 */
  function measure(foot = E.y > 0 && E.y >= E.max - 2) { page.style.transform = "none"; const zero = page.getBoundingClientRect().top; const long = Math.max(1, page.offsetHeight - H); E.max = long + hold(); blocks = [...page.querySelectorAll(".en-words, .en-chapter > header, .en-lead, .en-cards > article")].map(el => { const r = el.getBoundingClientRect(); return { el, a: r.top - zero, b: r.bottom - zero, hero: el.classList.contains("en-words"), o: -1 }; }); { const w = page.querySelector(".en-words"), r = w.getBoundingClientRect(); title = [r.left, r.top - zero, r.right, w.querySelector(".v4-body").getBoundingClientRect().bottom - zero];   /* 只算文字，不算按鈕：地球在字後面壓暗的範圍不變 */ } back.measure(W, H, zero, long); E.target = clamp(E.target, 0, E.max); E.y = clamp(E.y, 0, E.max); if (foot) E.y = E.target = E.max; /* 手機轉個方向，本來在頁尾就還在頁尾 */ key = ""; place(); }
  function place() { const k = pageY().toFixed(1); if (k !== key) { key = k; page.style.transform = `translate3d(0,${-k}px,0)`; } }
  /* 字：從下面進來、從上面離開，只淡入淡出 */
  function words(show) { const y = pageY(), big = W > 760 && H > 480;   /* 橫拿的手機和直拿用同一組：上方沒有導覽列 */ for (const b of blocks) { const o = show * (1 - ss(H * .84, H * .99, b.a - y)) * (b.hero ? ss(big?90:68, Math.max(big?94:72,Math.min(b.a,big?174:124)),b.a-y) : ss(H * .14, H * .27, b.b - y)), v = o < .005 ? 0 : o > .995 ? 1 : +o.toFixed(3); if (v !== b.o) { b.o = v; b.el.style.opacity = v; b.el.style.visibility = v ? "" : "hidden"; } } }

  /* 地球的三層各先畫一次到小小的圖裡（第一次用到著色器會頓，一格只做一層）；字也一屏一屏先畫好。都在別人看不到的地方 */
  async function tryOut(calm) { const small = new THREE.WebGLRenderTarget(16, 16), all = []; earth.scene.traverse(o => o.isMesh && all.push(o)); earth.update({ t: 1, cut: T_CUT, y: 0, time: 0, show: 0 }); earth.below(); for (const m of all) { const was = all.map(o => o.layers.mask); all.forEach(o => o.layers.set(o === m ? 0 : 9)); renderer.setRenderTarget(small); earth.draw(); renderer.setRenderTarget(null); all.forEach((o, i) => { o.layers.mask = was[i]; }); await calm(); } small.dispose(); }
  async function warm(calm) { if (shown) return; const two = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), foot = root.querySelector(".en-foot"), all = [...blocks.map(b => b.el), ...foot.children, earthPins]; for (const e of all) e.style.visibility = "hidden"; root.classList.add("is-warm");
    for (const e of all) { if (shown) break; e.style.opacity = 1; e.style.visibility = ""; if (page.contains(e)) page.style.transform = `translate3d(0,${(-e.offsetParent.getBoundingClientRect().top + page.getBoundingClientRect().top - e.offsetTop + H * .3).toFixed(1)}px,0)`; await two(); if (!shown) e.style.visibility = "hidden"; await calm(); }
    for (const e of [...foot.children, earthPins]) { e.style.visibility = ""; e.style.opacity = ""; } root.classList.remove("is-warm"); for (const b of blocks) b.o = -1; key = ""; if (shown) place(); }

  /* 載入畫面還蓋著的時候，結尾的字和按鈕一屏一屏先畫過一次：瀏覽器第一次畫某一種樣子要準備一兩百毫秒，在這裡做就看不到 */
  async function early() { const two = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), foot = root.querySelector(".en-foot"), all = [...blocks.map(b => b.el), ...foot.children, earthPins], old = all.map(e => [e.style.opacity, e.style.visibility]); root.classList.add("is-early"); for (const e of all) { e.style.opacity = 1; e.style.visibility = ""; }
    for (let y = 0; y <= E.max - hold() + H * .5; y += H * .6) { page.style.transform = `translate3d(0,${-Math.min(y, E.max - hold())}px,0)`; await two(); } all.forEach((e, i) => { [e.style.opacity, e.style.visibility] = old[i]; }); root.classList.remove("is-early"); key = ""; }

  /* 中文字型到了，就趁載入畫面還蓋著一次換好、量好、畫好（2026-12-29）。以前開場後才換，慢一點的電腦捲到海面會停 0.1 秒。
     字型太慢就先照原本的字畫；開場前來不及做的，再照舊等手停下來一塊一塊做 */
  let dressed = false, shownOnce = false;
  async function behind() {
    if (!app.behind) return; let here = false; const soon = ms => new Promise(r => setTimeout(r, ms)), own = [...new Set(root.textContent.match(/[\u3000-\u9fff\uff00-\uffef]/g) || [])].join("");
    const font = (async () => { await Promise.all([...document.querySelectorAll('link[rel="stylesheet"]')].filter(l => /fonts\.googleapis/.test(l.href) && l.media && l.media !== "all").map(l => new Promise(r => { l.addEventListener("load", r); l.addEventListener("error", r); }))); const got = await document.fonts.load('400 16px "Noto Sans TC"', own); here = got.length > 0; })().catch(() => { });
    await Promise.race([font, soon(1500), app.behind.last]);
    await app.behind.do(async () => { if (here && !shown) { for (const n of page.querySelectorAll(".en-words, .en-chapter")) n.classList.add("is-tc"); measure(); dressed = true; } await early(); shownOnce = dressed; }, true);   /* 和介面的預演同時做，不排隊（2026-12-30）*/
  }

  const api = {
    E, root, clouds, earth, back, T_CUT, get on() { return E.t > 0; }, get still() { return E.t === E.to && E.y === E.target; },
    /* 地都看不到了：我們的地景可以睡 */
    get covers() { return E.P > CUT && (earth.ready || !!E.failed); },
    get part() { return E.t < .5 ? null : E.y > back.top + hold() + (E.max - hold() - back.top) * .5 && E.y > E.max - H * .5 ? "contact" : pageY() > back.top - H * .6 ? "principles" : "earth"; },
    get foot() { return E.t > .5 && E.y > E.max - H * .42; },
    async load(calm, feed) { behind(); await clouds.load.catch(e => console.warn("雲沒有載到：", e)); if (clouds.mesh.material.uniforms.uDeck.value) { await feed(clouds.mesh.material.uniforms.uDeck.value); earth.deck(clouds.mesh.material.uniforms.uDeck.value); } await renderer.compileAsync(clouds.scene, clouds.cam).catch(() => { }); ok = true; },
    async loadRest(calm, feed) { const L = [], say = n => L.push([n, Math.round(performance.now())]); app.S.rest = L; try { const soon = ms => Promise.race([earth.load(calm, feed), new Promise(r => setTimeout(r, ms))]); await soon(20000); if (!earth.ready) { await calm(); await soon(8000); } say("地球"); await calm(); await renderer.compileAsync(earth.scene, earth.cam).catch(() => { }); await tryOut(calm); say("試畫"); await renderer.compileAsync(back.scene, back.cam).catch(() => { }); await back.load(calm, feed); say("背景"); if (!dressed) await chinese(calm); if (!shownOnce) await warm(calm); say("字"); } catch (e) { console.error("地球：", e); app.S.errors.push("地球：" + e); } E.ready = true; E.failed = !earth.ready; },   /* 地球太久沒有來：先給藍天和字，可以往下看；晚一點到了會自己出現 */
    resize(w, h) {
      const oldH=H, prev=hold(), foot=E.y>0 && E.y>=E.max-2;
      W=w; H=h;
      earth.resize(w,h);
      clouds.fit(w,h,newsBox?.());
      if(!foot && prev!==hold()){
        // Keep the same fraction of the turn on rotation or a mobile toolbar resize.
        const remap = y => y<=prev ? y*hold()/prev : hold()+(y-prev)*H/oldH;
        E.y=remap(E.y); E.target=remap(E.target); E.vy*=H/oldH;
      }
      measure(foot);
    },
    fit() { clouds.fit(W, H, newsBox?.()); },
    /* dir 1 往地球、-1 回到最新消息；同方向再捲會快一點 */
    push(dir) { const to = dir > 0 ? 1 : 0; if (to === E.to && E.t !== E.to) { E.boost = Math.min(1.42, E.boost + .14); return; } E.to = to; E.boost = 1; if (to) { E.y = E.target = E.vy = 0; } },
    set(t, y = 0) { E.film = undefined; E.t = E.to = t; E.v = 0; E.y = E.target = clamp(y, 0, E.max); E.vy = 0; if (t < 1) earth.below(); },
    get hold() { return hold(); }, stop(id) { return id === "principles" ? back.top + hold() : id === "contact" ? E.max : hold() * orbit().stop; },
    scroll(d) { E.target = clamp(E.target + d, 0, E.max); },
    step(dt, p, still, cut) {
      if (E.to === 1 && E.t === 0 && !E.ready) { hurry(); if (p < 1.97) E.to = 0; }   /* 等的時候往回捲就不去了 */ else if (E.t !== E.to) { if (still && E.ready) E.t = E.to; else { const dir = Math.sign(E.to - E.t); E.v += (dir * E.boost / SEC - E.v) * near(dt, 13); E.t = clamp(E.t + E.v * dt); if (!E.ready && dir > 0 && E.t > T_CUT) { E.t = T_CUT; E.v = 0; hurry(); return; } if ((E.to - E.t) * dir <= 1e-5) { E.t = E.to; E.v = 0; if (E.to) E.landed = performance.now(); } } }
      if (E.y !== E.target || E.vy) {
        // Exact critically damped step, independent of the display refresh rate.
        const x=E.y-E.target, k=GLIDE, v=E.vy+k*x, decay=Math.exp(-k*dt);
        const delta=(x+v*dt)*decay;
        E.vy=(E.vy-k*v*dt)*decay;
        E.y=clamp(E.target+delta,0,E.max);
        if (still || delta*x<=0 || (Math.abs(delta)<.12 && Math.abs(E.vy)<3)) {
          E.y=E.target;
          E.vy=0;
        }
      }
      const k = ss(0, 1, (p - 1.805) / .195); { const film = E.t > 0 ? filmP(E.t) : 2, to = E.t > 0 ? film : 2 * k, most = Math.max(2 * dt, Math.abs(film - (E.film ?? 2)) * 1.5); E.P = still || cut || E.film === undefined ? to : E.P + clamp(to - E.P, -most, most); E.film = film; }   /* 雲聚攏、散開最快一秒：飛過來的時候不會整片突然冒出來 */
      const show = ss(.80, 1, E.t), on = E.t > T_CUT; if (on !== shown) { shown = on; root.classList.toggle("is-on", on); if (!on) { earth.hide(); earth.below(); } } const live = E.t > .92; if (root.inert === live) root.inert = !live; if (on) { place(); words(show); } },
    /* 畫：回傳這一格有沒有畫。land() 畫我們的地景，rt() 給一張可以畫進去的圖 */
    draw(time, land, rt) { const cover = ok ? clouds.set(E.P, E.t, time) : 0; if (!api.covers) { if (land) land(); if (cover > .002) clouds.draw(); return !!land || cover > 0; }
      const y = pageY(), enter = back.enter(y), look = () => earth.update({ box: titleBox(), t: E.t, cut: T_CUT, y: Math.max(0, E.y-hold()), turn: turned(), time, show: ss(.84, 1, E.t) * (1 - ss(0, .25, enter)) }); if (enter > 0) { if (enter >= 1) { earth.hide(); return back.draw(y, time); } return back.draw(y, time, rt(), t => { look(); renderer.setRenderTarget(t); earth.draw(); renderer.setRenderTarget(null); }); }
      look(); renderer.setRenderTarget(null); earth.draw(); if (cover > .002) clouds.draw(); return true; }
  };
  /* 中文字型和前半頁同一套（Noto Sans TC）：介面那邊換好了，這裡的字也下載齊了，才在背後一塊一塊換上 */
  async function chinese(calm) { for (let i = 0; i < 60 && !document.querySelector("#ui .is-tc"); i++) await new Promise(r => setTimeout(r, 100));
    const own = [...new Set(root.textContent.match(/[\u3000-\u9fff\uff00-\uffef]/g) || [])].join(""); try { await Promise.race([document.fonts.load('400 16px "Noto Sans TC"', own), new Promise(r => setTimeout(r, 6000))]); } catch { }
    for (const n of [...page.querySelectorAll(".en-words, .en-chapter")]) { await calm(); n.classList.add("is-tc"); } await calm(); measure(); }
  document.fonts?.addEventListener?.("loadingdone", () => { clearTimeout(api.ft); api.ft = setTimeout(() => { if (E.t === 0 || E.y === E.target) measure(); }, 200); });
  return api;
}
