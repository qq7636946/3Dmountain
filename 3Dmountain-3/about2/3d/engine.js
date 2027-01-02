/* 2027-01-02 無縫換頁：換頁過來時山谷一好就先動，水滴從河面升起來，小水滴和介面再依序出來；直接打開、重新整理照舊有圓環 */
/* 內頁的 3D(2026-12-29,about2):首頁山道(index3)的河,每一站一顆水滴。節奏、字、開關都和 about.html 一樣,場景、對焦、水滴換成新的。
   捲動就是網頁自己的捲動;鏡頭跟著走。站數、圖、字全部從 HTML 讀,後台改內容就會跟著變。
   由 ride.js 叫起來(字先出場,這裡慢慢載)。第一格和第一張圖(posters/)是同一個鏡頭、同一個時間,所以圖拿掉的時候看不出來。
   網址參數:?u=3(直接到第幾站,可以有小數)、?hold=1(停住不動,拍照用)、?q=high|mid|low(畫質)、?rest=0(停著不省電) */
import * as THREE from "three";
import { PASSES, feed, frame, breathe, quickTick } from "./gpu.js";
import { createValley } from "./valley/valley.js";
import { createPost } from "./post.js";
import { createPlan, pacing, VIEW, clamp, mix, ss, near } from "./plan.js";
import { layout } from "./stations.js";
import { BEADS } from "./beads.js";
import { createBalls } from "./ball.js";
import { createTwins } from "./twins.js";

const Q = new URLSearchParams(location.search), doc = document, root = doc.documentElement, less = matchMedia("(prefers-reduced-motion: reduce)").matches, V3 = THREE.Vector3;
const LOOK = { tilt: 1, glide: 2.6 };
const TIME = { open: 1150, close: 1000, swap: 1150 }, FIRST = 6;                                                                       /* 打開、關掉、換到下一顆：毫秒；第一張圖是第幾秒的水面 */

export async function start(page) {
  const stops = page.stops, n = stops.length, canvas = page.canvas;
  /* 依序進場，秒數從山谷動起來開始算。rise 水滴升上來多久、deep 從幾公尺下面（河面）開始、small 一開始多小、dew 小水滴幾秒到幾秒浮出來、ui 導覽、左邊刻度、右邊圓盤、下面那些各在幾秒出來、end 全部結束 */
  const SOFT = !!window.__LOAD__?.quiet, ENTER = window.__IV_ENTER__ = { rise: 2.1, deep: .60, small: .60, dew: [.8, 2.4], ui: { top: 0, nav: .7, rail: 1, tele: 1.3, foot: 1.6 }, end: 2.5 }; let intro = null;
  const enter = dt => { const t = intro.t += dt, q = clamp(t / ENTER.rise); intro.k = 1 - (1 - q) ** 3; intro.a = ss(0, .30, q); intro.dew = ss(ENTER.dew[0], ENTER.dew[1], t); if (t > ENTER.end) intro = null; };
  /* 第一個畫面（海報＋標題＋水晶介面）先交給螢幕畫出一格，立刻開 3D，不等 900ms 觀察器逾時 */
  if (!doc.hidden && !performance.getEntriesByName("first-contentful-paint").length) await new Promise(r => { requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); setTimeout(r, 200); });      /* 2026-12-29 等到「真的畫出去」才開 3D:以前只等到那一格的開頭,開 3D 就把它擋住,第一個畫面晚七百毫秒才看得到 */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(0x7fa3c2, 1); renderer.debug.checkShaderErrors = Q.has("check");
  /* 2026-12-29 進場快半秒:問顯示卡「你會不會這個」的時候,瀏覽器要等它把手上的事全部做完。所以一次問完,而且排在交出任何著色器之前(以前排在後面,每次白等四百到七百毫秒) */
  for (const k of ["WEBGL_compressed_texture_s3tc", "EXT_texture_compression_bptc", "EXT_texture_compression_rgtc", "WEBGL_compressed_texture_astc", "EXT_texture_filter_anisotropic", "WEBGL_multi_draw", "KHR_parallel_shader_compile", "EXT_disjoint_timer_query_webgl2", "WEBGL_debug_renderer_info"]) renderer.getContext().getExtension(k); renderer.capabilities.getMaxAnisotropy();
  /* three.js 每 10 毫秒問一次「著色器編好了沒」，每問一次整頁都停下來等顯示卡回答。改成先丟一面小旗子，旗子回來（顯示卡有空了）才真的去問 */
  { const g = renderer.getContext(), ask = g.getProgramParameter.bind(g); let flag = null, until = 0; g.getProgramParameter = (p, n) => { if (n !== 0x91B1 || performance.now() < until) return ask(p, n); if (!flag) { flag = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); if (flag) return false; return ask(p, n); } if (g.getSyncParameter(flag, g.SYNC_STATUS) !== g.SIGNALED) return false; g.deleteSync(flag); flag = null; until = performance.now() + 3; return ask(p, n); }; }
  const gl = renderer.getContext(), dbg = gl.getExtension("WEBGL_debug_renderer_info"), gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "", small = Math.min(innerWidth, innerHeight) < 760 && matchMedia("(pointer: coarse)").matches;
  /* 2026-12-29 十年前的電腦也要順：內顯之外，舊的 GeForce／Quadro／Radeon 和 AMD 內顯也走省力的那一套（以前當成高階，結果又慢又糊）。看名字猜不到的，這一次量到太慢就記下來，下次直接走省力的 */
  const OLD = /Intel|UHD|Iris|Microsoft Basic|SwiftShader|Mali|Adreno [1-6]|GeForce (GT |GTS |MX|\d{3}M|GTX? ?[4-9]\d\d\b|GTX? ?[4-9]\d\dM|GTX 10[35]0)|Quadro (K|M|P[4-6]\d\d\b|[2-6]000)|NVS|Radeon ?(\(TM\)|HD|R[5-9]\b|RX ?(4[5-6]0|5[3-6]0)|Vega|Graphics|\d{3}M)/i, slow0 = (() => { try { return localStorage.getItem("iv-slow") === gpu; } catch { return false; } })();
  const tier = Q.get("q") || (small ? "low" : OLD.test(gpu) || slow0 ? "mid" : "high"), fine = tier === "high", weak = tier === "low";
  const post = createPost(renderer, tier), F = post.u, cam = new THREE.PerspectiveCamera(55, 1, .1, 4000), balls = createBalls({ renderer, post, tier });
  /* 進場時用 quickTick（1ms 內喚醒）輪詢 GPU 旗標，不為每一次旗標白睡一整個 16.7ms 螢幕週期 */
  const quiet = async () => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!f) return; gl.flush(); for (let i = 0; i < 240; i++) { await quickTick(); if (gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED) break; } gl.deleteSync(f); };
  /* 2026-12-29 換站的時候,上面那一排和右邊的圓盤會輕輕換字。瀏覽器第一次做這個動作要停五十毫秒(以前停在第一站和第二站中間):第一張圖還蓋著的時候,先用看不見的一份做一次 */
  const skin = (async () => { for (const f of page.warm(true)) f(); const box = doc.getElementById("iv-warm"); if (box) for (const k of [".ux-nav", ".ux-tele"]) { const c = doc.querySelector(k)?.cloneNode(true); if (c) { c.inert = true; c.classList.add("is-swap"); box.append(c); } } await frame(); })().catch(() => { });
  for (const s of PASSES) renderer.compile(s, cam);      /* 水滴和後製的著色器最先交給顯示卡編譯：它們不用等任何檔案 */
  let ready_ = null; const lit = new Promise(r => { ready_ = r; });      /* 第一張 3D 畫面亮出來了 */
  const valley = createValley({ renderer, camera: cam, base: new URL(page.world, doc.baseURI).href, tier, phone: small, still: less, wait: () => S.ready ? frame() : breathe(), onLoad: f => page.load(f * .9), from: () => S.u, shown: () => lit, plan: () => plan }), twins = createTwins({ valley, balls, tier });
  balls.attach(valley); if (window.__LOAD__?.up && !SOFT) for (const k of ["both", "open"]) balls.kind(k).ready(renderer).catch(() => { });

  /* 這個螢幕一秒幾格（載入的時候就開始數） */
  let beat = 16.7, best = 0; const gaps = []; function tick(d) { if (d < 3 || d > 40 || gaps.push(d) < 60) return; const b = gaps.sort((x, y) => x - y)[12]; gaps.length = 0; best = best ? Math.min(best, b) : b; if (b < beat - .4 || b > beat + 3) beat = +b.toFixed(2); }
  { let w = 0; const count = t => { if (S.ready) return; if (w) tick(t - w); w = t; requestAnimationFrame(count); }; requestAnimationFrame(count); }

  /* 路和球 */
  let lost = false, W = 0, H = 0, plan = null, pace = null, list = [], tall = false, lighter = 1, roomy = false, was = "";
  let long = 1;      /* 最後一段比別段長幾倍 */
  function resize() {
    /* 高度看畫布自己的（100lvh）：手機的網址列收起來、跑出來的時候，畫面不會重做也不會被拉長 */
    const high = canvas.clientHeight || innerHeight, key = [innerWidth, high, devicePixelRatio, lighter, roomy].join(); if (key === was) return page.measure(); was = key; S.drawn = false;
    W = innerWidth; H = high; const max = fine || roomy ? 3.2e6 : weak ? 1.2e6 : 2e6, r = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(max / (W * H))) * lighter; renderer.setPixelRatio(r); renderer.setSize(W, H, false); const w = Math.round(W * r), h = Math.round(H * r); post.size(w, h); balls.size(renderer.domElement.width, renderer.domElement.height); cam.aspect = W / H;
    cam.fov = 0;
    if (!plan || tall !== W < H) { tall = W < H; const old = list; plan = createPlan({ layout: layout(n, tall), view: tall ? VIEW.tall : VIEW.wide }); pace = pacing(plan, page.SQ); list = plan.balls.map((b, i) => ({ ...b, pic: stops[i], r0: b.r, tex: old[i]?.tex, map: old[i]?.map, big: old[i]?.big, clear: 0, focus: stops[i].focus, zoom: stops[i].zoom, aspect: old[i]?.aspect || 16 / 9, a: 1, in: old[i]?.in || 0, wy: b.y, rip: 0, on: {} })); page.sides(list.map(b => b.side)); beads = sow(); }
    page.measure(); }

  /* 沿路的小水珠:位置固定在河上,鏡頭往前就一顆一顆從旁邊擦過去;近的化成大片光斑、遠的縮成柔柔的一點。位置先算好(beads.js),不會碰到岩石和草。?beads=0 不要 */
  function sow() { return Q.get("beads") === "0" ? [] : (tall ? BEADS.tall : BEADS.wide).map(([u, x, y, z, r], j) => ({ i: 40 + j, u, x, y, z, r, clear: 1, a: 1, s: 0, look: [0, 0], focus: [.5, .5], bead: true, on: {} })); }
  let beads = [];

  /* 圖：只留附近幾顆在顯示卡裡；小圖（倒影用）每一張都有 */
  const get = pictures();
  const tex = (bmp, mip = true) => { const t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const cells = [], mini = i => cells[i] ||= (async () => { const s = stops[i], p = await get(s.small || s.picture, s.small ? 0 : 480); page.small(i, balls.stamp(i, p, s.focus, s.zoom)); p.close?.(); })().catch(() => { cells[i] = null; });      /* 小圖：倒影和下面那一排小球共用 */
  /* 2026-12-29 省電：內顯和手機，河上的水滴只有兩三百點大，先用小一號的圖（大圖上傳一次會頓 60–90 毫秒）；點開來放滿畫面的那一顆才換成大圖 */
  function dress(b, big = fine, near = false) { return b.busy || (b.tex && b.tex !== balls.none && (b.big || !big) || b.wait > performance.now() ? null : b.busy = fetch1(b, big, near)); }
  async function fetch1(b, big, near = false) { try { const hi = near || !S.ready, [p, m] = await Promise.all([get(b.pic.picture, !big ? 960 : tier === "low" ? 1280 : Math.min(2560, Math.max(1920, renderer.domElement.width)), hi), b.pic.map && !b.map ? get(b.pic.map, 0, hi).catch(() => null) : null, mini(b.i)]); const c = list[b.i]; c.aspect = p.width / p.height; const t = tex(p); await feed(renderer, t, S.ready ? frame : breathe); if (m) { c.map = tex(m, false); renderer.initTexture(c.map); } const was_ = c.tex; c.tex = t; c.big = big; if (was_ && was_ !== balls.none) { was_.image?.close?.(); was_.dispose(); } if (b.i === S.open) S.drawn = false; } catch (e) { console.warn("圖沒有載到：", e.message); list[b.i].tex ||= balls.none; list[b.i].wait = performance.now() + 8000; } b.busy = null; }
  const BACK = tier === "low" ? 14 : 26, first = () => Promise.race([Promise.all(list.filter(b => Math.abs(b.u - S.u) < 20).map(b => dress(b, fine, true))), new Promise(r => setTimeout(r, 2000))]);
  /* 遠的就還給顯示卡；打開的時候，按「上一個／下一個」會到的那兩顆留著 */
  const free = b => { if (b.tex !== balls.none) { b.tex.image?.close?.(); b.tex.dispose(); } b.map?.dispose(); b.tex = b.map = null; b.big = false; }, beside = b => S.open >= 0 && n > 1 && [1, n - 1].includes(Math.abs(b.i - S.open));

  /* 狀態 */
  const S = { u: 0, target: 0, vp: 0, q: 0, time: 0, frames: 0, ready: false, active: -2, open: -1, k: 0, dir: 0, swap: null, want: -1, covered: false, drawn: false, fine, gpuMs: null, p: 0, s: 0, vs: 0, seen: -1, here: Q.has("hold"), calm: true };
  /* 2026-12-29 「清水變成圖」「點開」的著色器在背景編:還沒編好就碰到它,瀏覽器會整頁停下來等(第一次來的人可以停好幾秒)。所以沒好之前先不用它:水滴多當一下清水、打開的動作在包住畫面之前多等一下 */
  const late = { both: 0, open: false };
  const spot = {}, now = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 55 }, v = new V3(), corner = () => { const t = Math.tan(cam.fov * Math.PI / 360) * Math.hypot(1, cam.aspect); return t / Math.sqrt(1 + t * t); };
  /* 2026-12-30 滑順和節奏照 play-invest-2.html(兩頁一樣):像一條調到剛好不會彈的彈簧,直接走向下一站,起步快、收尾柔,一次到位。
     follow 跟得多緊、push 起步多快、top 每秒最多走幾站(離得越遠越快)、last 最後一段是平常一段的幾倍久。球、鏡頭、字全部看 S.p,所以永遠同時到 */
  const PACE = window.__IV_PACE__ = { follow: 4.8, push: 3.4, top: .92, last: 1.35 }, V = s => s <= n ? s : n + (s - n) * PACE.last, sV = v => v <= n ? v : n + (v - n) / PACE.last;
  function glide(dt) {
    if (S.p !== S.seen) { S.s = page.SQ(S.p); S.vs = 0; } page.gate(S.s); const to = page.heading(), c = V(to), h = dt / 2, f = PACE.follow; let v = V(S.s);
    for (let i = 0; i < 2; i++) { const C = c - v, top = PACE.top + 1.2 * Math.max(0, Math.abs(to - sV(v)) - 1); let a = C * f * f - 2 * f * S.vs; if (a * C > 0) a = clamp(a, -PACE.push, PACE.push); S.vs = clamp(S.vs + a * h, -top, top); v += S.vs * h; }
    S.s = sV(v); if (Math.abs(c - v) < 5e-5 && Math.abs(S.vs) < 1e-4) { S.s = to; S.vs = 0; } S.here = S.s === to && !S.vs; S.vp = S.vs; S.p = S.seen = page.QS(S.s); S.u = pace(S.p);
  }
  const ease = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2, soft = k => k * k * k * (k * (k * 6 - 15) + 10);

  /* 球在哪裡全部由捲動決定（plan.place）：手一停就停，沒有彈跳、沒有自己上下晃。水紋跟著它升降的快慢變大變小 */
  function place(b, dt, force) { const o = plan.place(b.i, S.u, now, b.at0 ||= {}), v = force || !dt ? 0 : Math.abs(o.y - b.wy) / dt; if (!b.i && !less && S.open < 0) o.y += Math.sin(S.time * 1.22) * .034 * (1 - ss(0, 1.8, S.u - plan.from)); if (intro && !b.i) { o.y -= ENTER.deep * (1 - intro.k); o.r *= ENTER.small + (1 - ENTER.small) * intro.k; } b.x = o.x; b.z = o.z; b.wy = o.y; b.r = o.r; b.e = o.e; b.rip = force || less ? 0 : b.rip + (Math.min(1, v * .5) + (b.touch || 0) - b.rip) * (1 - Math.exp(-dt * 3)); b.touch = (b.touch || 0) * Math.exp(-dt * 1.6); return o; }
  /* 站在那一站的時候，球會在畫面的哪裡（換螢幕大小才重算）。k＝世界的一單位是幾點 */
  function home(b) { const key = was + plan.from; if (b.key !== key) { const p = plan.pose(b.u, {}), c = Math.cos(p.pitch), e = new THREE.PerspectiveCamera(plan.lens(cam.aspect, p.fov), cam.aspect, .1, 100); e.position.set(p.x, p.y, p.z); e.lookAt(p.x + Math.sin(p.yaw) * c, p.y + Math.sin(p.pitch), p.z - Math.cos(p.yaw) * c); e.updateMatrixWorld(); b.home = balls.project(e, { ...plan.balls[b.i], r: b.r0 }, {}); b.home.k = H / 2 / Math.tan(e.fov * Math.PI / 360) / -b.home.cz; b.key = key; } return b.home; }

  /* 字後面：畫面自己暗下來一點，像一片很大很柔的雲影，跟著字走（不是在上面蓋一塊顏色）。兩片輪流：換站的時候一片淡出、另一片淡進。
     */
  const SHADE = window.__IV_SHADE__ = { open: .60, phone: .68, wide: 1.35, high: 5, soft: 2.2, fade: 2.3, end: .84, endPhone: .95, sea: 62, seaWide: .86, seaPhone: .70 };      /* sea = 走到這裡以後的站在外海上,天空和海面自己就乾淨,字後面不用那麼深 */      /* 開場字後面那片影子:多深(phone = 手機)、左右多窄、上下多矮、邊緣多軟(數字越小越軟) */
  const dusk = [{ i: -9, k: 0 }, { i: -9, k: 0 }];
  function shade(dt, force) {
    const w = S.open < 0 || S.dir < 0 && S.k < .3 ? page.words() : null, k = !w ? 0 : w.i < 0 ? (tall ? SHADE.phone : SHADE.open) : w.i >= n ? (tall ? SHADE.endPhone : SHADE.end) : S.u > SHADE.sea ? (tall ? SHADE.seaPhone : SHADE.seaWide) : 1; let s = w && dusk.find(d => d.i === w.i), busy = false;
    if (w && !s) { const f = dusk[0].k <= dusk[1].k ? dusk[0] : dusk[1]; if (f.k < .012 || force) { s = f; s.i = w.i; s.k = 0; } else busy = true; }
    dusk.forEach((d, j) => { const to = d === s ? k : 0; d.k = force ? to : d.k + (to - d.k) * (1 - Math.exp(-dt * (to ? (S.u > SHADE.sea ? 2 : 3) : busy ? 9 : 4.5))); if (Math.abs(to - d.k) < .003) d.k = to; else busy = true; if (d === s) F.uAt.value[j].set(w.x / W, 1 - w.y / H - (w.i < 0 ? .055 : w.i >= n && !tall ? .06 : 0), w.i < 0 ? (tall ? 1.95 : SHADE.wide) * W / H : w.i >= n ? 1 / (w.w / 2 / W + (tall ? .16 : .15)) : 1 / (w.w / 2 / W + (tall ? .10 : .115)), w.i < 0 ? (tall ? 6.5 : SHADE.high) : w.i >= n ? 1 / (w.h / 2 / H + .18) : 1 / (w.h / 2 / H + (tall ? .12 : .15))), F.uAtE.value.setComponent(j, w.i < 0 ? SHADE.soft : SHADE.fade); F.uAtK.value.setComponent(j, d.k); }); { const a = dusk.reduce((v, d) => v + (d.i < 0 ? d.k : 0), 0), b = dusk.reduce((v, d) => v + d.k, 0); F.uWarm.value = b > 0 ? a / b : 0; } if (busy) S.calm = false;
  }

  /* 遠近（12-26：後面的水滴要比較模糊，要有層次）：像一顆真的鏡頭，對焦在現在看的那一顆。
     離焦距越遠越模糊（算法和相機一樣：1/距離 差多少），後面的還蒙上一點空氣的顏色，擦過鏡頭的那一顆也會化開。
     只跟捲動有關：走近一站慢慢對到焦，離開就放掉，手停就停。DEPTH.k＝0 就是原來的樣子（網址 ?depth=0） */
  let open_ = 0;      /* 光圈現在開多大 */
  const DEPTH = window.__IV_DEPTH__ = { k: Q.has("depth") ? +Q.get("depth") : 1, far: 11, near: 16.5, most: 26, land: 2.9, front: 3.4, limit: 9, air: .017 };      /* far 後面的球多模糊、near 擦過鏡頭的多模糊、most 上限（點，畫面高 900 的時候）；land 遠山、front 前景的草和石頭多模糊、limit 上限；air 後面的球蒙上多少空氣 */
  /* 開場：對焦在水滴上，前景的草和遠山都稍微退到焦外；水滴往前飄的時候焦點跟著它走，到站接回平常那一套 */
  const LEAD = window.__IV_LEAD__ = { land: .62 }, opened = () => 1 - ss(plan.from + .4, plan.from + (plan.at(0) - plan.from) * .55, S.u), sharp = () => { const f = plan.view.d * 1.02, b = list[0]; return S.u < plan.at(0) && b?.on.d ? Math.max(b.on.d, f) : f; };
  const focus = () => { let e = 9; for (const b of list) e = Math.min(e, Math.abs(b.e)); return DEPTH.k * (1 - ss(.06, .40, e)); };      /* 停在一站的時候，光圈慢慢打開、遠山退到焦外；兩站中間整個放掉，和首頁山道一樣清楚 */
  function lens(b, k) { const o = b.on, h = renderer.domElement.height, f = sharp(), z = Math.max(0, Math.abs(f / Math.max(.3, o.d) - 1) - .10); b.blur = DEPTH.k * k * (b.bead ? 1 : .4 + .6 * open_) * Math.min(DEPTH.most * h / 900, o.r * h * (b.bead ? .5 : .34), (o.d > f ? DEPTH.far : DEPTH.near) * z * h / 900); if (b.blur < .5) b.blur = 0; b.air = DEPTH.k * k * clamp((o.d - 5) * DEPTH.air, 0, .30); }

  let rest_ = false;
  function step(ms, force) {
    const dt = force ? 1 / 60 : Math.min(.05, (ms - step.was) / 1000 || 0); step.was = ms; S.time += dt; const t = S.time; if (intro && !intro.hold && !force) enter(dt);
    if (!S.fix && !force && S.open < 0) page.settle(); if (!S.fix) { S.q = page.where(); S.target = pace(S.q); } if (force) { S.p = S.q; S.u = S.target; S.vp = 0; } else if (S.open < 0 && !(window.__LOAD__?.up)) glide(dt);      /* 載入圓環還在：鏡頭停在開頭，打開了才往前走（2027-01-01） */
    if (late.both > 0 && late.both < 1) late.both = Math.min(1, late.both + dt * 1.4);
    if (S.dir) { S.k = clamp(S.k + S.dir * dt * 1000 / (S.dir > 0 ? TIME.open : TIME.close)); if (S.dir > 0 && !late.open && !force) S.k = Math.min(S.k, .22); if (S.k >= 1 && S.dir > 0) { S.dir = 0; page.opened(S.open); for (const d of [1, n - 1]) dress(list[(S.open + d) % n]); } if (S.k <= 0 && S.dir < 0) { S.dir = 0; S.open = -1; page.closed(); } }
    plan.pose(S.u, now); cam.fov = plan.lens(cam.aspect, now.fov); S.calm = true;

    /* 打開：鏡頭不動，球在原地長大，把整個畫面包住；之後就是一頁普通的資訊（一張圖＋HTML 的字），3D 停住不畫 */
    let flat = 0, edge = 0, B = S.open >= 0 ? list[S.open] : null; const e = B ? soft(S.k) : 0;
    const swell = o => { const D0 = o.d, D1 = B.r / corner() * .93, D = D0 * (D1 / D0) ** e, a = (1 - ss(0, .8, S.k)) / D0, x = o.cx * a, y = o.cy * a, grow = D1 / D; flat = ss(.40, .97, grow); edge = ss(.34, .62, grow); balls.spot(cam, B.r, x * D, y * D, -Math.sqrt(1 - x * x - y * y) * D, o); };
    S.covered = !!B && S.k >= 1 && !S.dir;
    cam.position.set(now.x, now.y, now.z); const c = Math.cos(now.pitch); cam.lookAt(v.set(Math.sin(now.yaw) * c, Math.sin(now.pitch), -Math.cos(now.yaw) * c).add(cam.position)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    balls.sky(valley); balls.time(t, S.p);

    /* 哪幾顆看得到；最近的三顆映在水裡 */
    const show = []; for (const b of list) { const w = place(b, dt, force); balls.project(cam, w, b.on); Object.assign(b.on, { w }); const ahead = b.u + b.d - S.u, far = ss(.02, .30, b.r / b.r0); if (ahead < 40 && ahead > -BACK) dress(b); else if (b.tex && S.ready && (ahead > 46 || ahead < -BACK - 14) && b.i !== S.want && !beside(b)) free(b); b.on.far = far; b.in = b.tex ? force ? 1 : Math.min(1, (b.in || 0) + dt * 1.6) : 0; b.clear = b.i ? 0 : (1 - b.at0.fill * b.in * (force ? 1 : late.both)) * (b === B ? 1 - ss(0, .3, S.k) : 1); /* 後面的小水滴走到字底下：先淡掉，字移開了再回來（後台的字長短不一定，永遠不會疊在一起） */
      if (b.on.on && b !== B) { const gap = b.i === page.now() ? 1e5 : page.clear(b.on.x * W, (1 - b.on.y) * H, b.on.r * H); if (gap < 6) b.hide = 1; else if (gap > 14) b.hide = 0; } const cut = b.hide || 0; b.cut = force ? cut : (b.cut || 0) + (cut - (b.cut || 0)) * (1 - Math.exp(-dt * 6)); b.a = (b.i ? b.in : 1) * far * (1 - b.cut) * (intro ? b.i ? intro.dew : intro.a : 1);
      b.look = [clamp((plan.layout.st[b.i].x - (b.on.x - .5) * 2 * cam.aspect) * .06, -.10, .10), clamp((b.on.y - .5) * .08, -.05, .05)]; if (b === B) swell(b.on); if (b.on.on && b.on.d < 46 && b.on.cz < -.05 && b.r > .03 * b.r0 && b.a > .004) show.push(b); }
    /* 字跟在水滴旁邊：位置照球算（不含平常那一點點浮動，停下來字是穩的） */
    if (S.open < 0) for (const b of list) if (Math.abs(b.e) < .75) { const past = b.e > 0, o = past ? home(b) : b.on; if (!past && !o.on) continue; let y = (1 - o.y) * H; if (tall) { const s = home(b); y = Math.max(y + o.r * H, (1 - s.y + s.r) * H - 8) - o.r * H; }      /* 手機：字只跟著往下讓，不會被帶上去蓋到後面的小水滴 */
      /* 橫的畫面:左右一開始就排在到站的位置,只跟著水滴上下,不會先往旁邊滑、再滑回來 */ const z = tall ? o : home(b); page.follow(b.i, z.x * W, y, z.r * H, plan.view.text, 1 + .22 * ss(0, .4, b.e), dt, force, S.calm && S.vp === 0); }
    const drops = show.slice().sort((a, b) => b.on.d - a.on.d); if (S.open < 0 || S.k < .5) { const w = page.words(); for (const b of beads) { const D = b.u - S.u; if (D < -1.5 || D > 17) { b.off = b.s = 0; continue; } const o = balls.project(cam, b, b.on); if (!o.on || o.cz > -.35) continue; let c = 1e5; if (w) c = Math.hypot(Math.max(0, Math.abs(o.x * W - w.x) - w.w / 2), Math.max(0, Math.abs((1 - o.y) * H - w.y) - w.h / 2)) - o.r * H; for (const d of drops) c = Math.min(c, Math.hypot((o.x - d.on.x) * W, (o.y - d.on.y) * H) - (o.r + d.on.r) * H - 26); b.off = c < 6 ? 1 : c > 40 ? 0 : b.off || 0; b.s = force ? b.off : b.s + (b.off - b.s) * (1 - Math.exp(-dt * (b.off ? 9 : 2.4)));      /* 字來了慢慢淡掉、走了慢慢回來,不會忽然不見 */ b.a = (1 - ss(9, 15, o.d)) * ss(1.1, 2.1, o.d) * (1 - b.s) * (B ? 1 - ss(0, .4, S.k) : 1) * (intro ? intro.dew : 1); if (b.a > .01) show.push(b); } }
    show.sort((a, b) => b.on.d - a.on.d); const near3 = drops.slice(-3).reverse(), D = valley.drop; for (let i = 0; i < 3; i++) { const b = near3[i], f = b ? b.a * (1 - ss(16, 30, b.on.d)) * (b === B ? 1 - ss(.1, .7, S.k) : 1) : 0; if (b) { const low = 1 - ss(.9, 2.2, b.wy - b.r); D.uBall.value[i].set(b.x, b.wy, b.z, b.r); D.uBallA.value[i].set(f * (.10 + b.rip) * low, f * .85, f * .55, f * .55); } else D.uBallA.value[i].set(0, 0, 0, 0); } D.uBallOn.value = near3.length ? 1 : 0; twins.set(near3, B, S.k);

    shade(dt, force); const at = open_ = focus(); 
    if (!S.covered) {
      post.lens(sharp(), Math.max(at, LEAD.land * DEPTH.k * opened()), DEPTH.land * (tall ? .55 : 1), DEPTH.front * (tall ? .7 : 1), DEPTH.limit);      /* 焦點一直跟著水滴，只有光圈開大、收小 */
      valley.update(now, now.p, { time: t, dt, cut: force, rest: rest_, w: W, h: H });
      post.draw(valley.scene, cam);
      for (const b of show) { b.open = b === B ? flat : 0; b.wet = b === B ? edge : 0; lens(b, b === B ? 1 - ss(0, .3, S.k) : 1); if (b === B) b.look = b.look.map(v => v * (1 - flat)); balls.draw(cam, b, b.on); }
    } else { renderer.setRenderTarget(null); B.blur = B.air = 0; B.open = B.wet = B.a = 1; B.look = [0, 0]; balls.draw(cam, B, { ...B.on, on: true }); S.drawn = true; }

    if (S.open >= 0 && !list[S.open].big) dress(list[S.open], true); if (S.want >= 0 && !list[S.want].big) dress(list[S.want], true);
    /* 換到下一顆：從中間長出來 */
    if (S.swap) { const s = S.swap; s.k = Math.min(1, s.k + dt * 1000 / TIME.swap); const b = list[s.to], g = soft(s.k), r = 1, D1 = r / corner() * .93, D = 26 * (D1 / 26) ** g, grow = D1 / D, o = { cx: s.side * .55 * (1 - ss(0, .7, g)) * D * .5, cy: 0, cz: -D, d: D, on: true }; const E = cam.projectionMatrix.elements, sn = Math.min(.9999, r / Math.hypot(o.cx, D)); o.x = E[0] * o.cx / D * .5 + .5; o.y = .5; o.r = sn / Math.sqrt(1 - sn * sn) * E[5] * .5; balls.draw(cam, { ...b, blur: 0, air: 0, r, a: ss(0, .16, s.k), look: [0, 0], open: ss(.40, .97, grow), wet: ss(.34, .62, grow) }, o); if (s.k >= 1) { S.swap = null; S.open = s.to; S.fix = null; S.want = -1; page.go(s.to, true); S.q = S.p = page.where(); S.u = S.target = pace(S.q); S.drawn = false; page.opened(s.to); for (const d of [1, n - 1]) dress(list[(s.to + d) % n]); } }
    S.frames++;
    if (S.open < 0) { const i = page.step(S.p, plan.stage(S.u)); if (i !== S.active) S.active = i; } page.course(S.p);
  }
  step.was = 0;

  /* 開關 */
  const api = { S, plan: () => plan, list: () => list, cam, valley, post, balls, twins, renderer, THREE, page, tier, gpu, step, resize, now,
    open(i) { if (S.open >= 0 || S.dir || !list[i]) return false; if (!list[i].tex) { dress(list[i]); list[i].tex = balls.none; } S.open = i; S.k = 0; S.dir = 1; S.vp = 0; page.opening(i); return true; },
    poke(b) { if (less || S.open >= 0 || !S.ready) return; b.touch = 1.4; },                        /* 滑鼠碰到水滴：下面的水面漾開一圈 */
    close() { if (S.open < 0) return; if (S.swap) { page.quit = true; return; } S.want = -1; S.dir = -1; page.closing(S.open); },
    turn(d) { if (!S.covered || S.swap) return; const to = (S.open + d + n) % n; if (to === S.open) return; S.want = to; const go = () => { if (S.want !== to || !S.covered || S.swap) return; if (!list[to].tex) return void setTimeout(go, 40); S.swap = { to, k: 0, side: Math.sign(d) }; page.turning(to); }; dress(list[to], true); go(); },
    jump(to) { if (!S.covered || S.swap || to === S.open) return; api.turn(to - S.open); },
    bare() { intro = { t: 0, k: 0, a: 0, dew: 0, hold: true }; },      /* 拍第一張圖用：沒有水滴的山谷 */
    shot(q, t = 6, k = 0) { S.fix = true; S.q = S.p = q; S.target = S.u = pace(q); S.time = t; S.open = k > 0 ? Math.round(q - .5) - 1 : -1; S.k = k; S.dir = 0; for (let i = 0; i < 2; i++) { S.time = t; step(performance.now(), true); } } };
  window.__IV__ = api; page.bind(api);

  resize();
  if (Q.has("u")) { page.go(+Q.get("u") - 1, true); }
  /* 開場或指定站附近的球圖先在背景執行緒開抓，和著色器編譯同步進行 */
  S.q = page.where(); const early = !page.asked && !Q.has("u") && !Q.has("hold") && S.q < 2.7; S.target = pace(S.q); S.p = early ? 0 : S.q; S.u = early ? plan.from : S.target; S.vp = 0;
  const warmBalls = first(); page.load(.04); await valley.ready;
  addEventListener("resize", () => { const q = S.q, k = was, t = tall; resize(); if (was === k || !S.ready || lost) return; if (!S.fix) page.keep(q); if (t !== tall) { S.p = q; S.u = S.target = pace(q); S.vp = 0; } step(step.was); });
  { const jobs = [valley.scene, ...PASSES].map(s => renderer.compileAsync(s, cam).catch(() => { })); await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 6000))]); }
  const show = () => { const q = S.fix; S.fix = true; const to = S.target, at = S.q; S.target = S.u; S.q = S.p; S.time = FIRST - 1 / 60; step(performance.now(), true); S.target = to; S.q = at; S.fix = q; };
  /* 2026-12-29 進場不卡：2×2 熱機改成時間預算批次提交（不再每畫一個 2×2 就睡一格 16.7ms）；
     從頂端進場時第一顆是純清水水滴（b.clear＝1），不用卡住畫面乾等第一站大圖；高階卡改在開始跑之後邊走邊量 GPU 時間，不再進場前偷畫十幾張全螢幕測速 */
  show.at = () => { S.u = S.target = plan.from; S.time = FIRST; plan.pose(S.u, now); cam.fov = plan.lens(cam.aspect, now.fov); cam.position.set(now.x, now.y, now.z); const c = Math.cos(now.pitch); cam.lookAt(v.set(Math.sin(now.yaw) * c, Math.sin(now.pitch), -Math.cos(now.yaw) * c).add(cam.position)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  /* 第一次畫一樣東西,瀏覽器要在當場把它準備好:先在兩點大的小圖上各畫一次 */
  async function touch(m) { const kids = valley.scene.children, keep = kids.map(k => k.visible), t = post.tiny(); kids.forEach(k => { k.visible = k === m; }); renderer.setRenderTarget(t); renderer.render(valley.scene, cam); renderer.setRenderTarget(null); kids.forEach((k, i) => { k.visible = keep[i]; }); await breathe(); }
  async function prime() { await skin; const u0 = S.u, t0 = S.target; show.at(); valley.update(now, now.p, { time: FIRST, dt: 0, cut: true, w: W, h: H }); const t = post.tiny(); await breathe();
    valley.parts.grass?.prime?.(); for (const m of valley.scene.children.slice()) await touch(m);
    for (const p of [...post.passes, post.fin, balls.kind("clear"), balls.kind("pic"), balls.bokeh]) { p.draw(renderer, t); renderer.setRenderTarget(null); await breathe(); }
    /* 糊掉的水滴是畫在另一種格式的小圖上:顯示卡把它當成新的著色器,第一次用會停五十毫秒(以前就停在第二站前面)。這裡先畫兩點 */
    { const T = balls.tile; T.viewport.set(0, 0, 2, 2); T.scissor.set(0, 0, 2, 2); T.scissorTest = true; for (const k of ["clear", "pic"]) { balls.kind(k).draw(renderer, T); renderer.setRenderTarget(null); await breathe(); } }
    await quiet(); S.u = u0; S.target = t0; }
  root.dataset.iv = "ready"; await frame();      /* 這個字一改，整頁樣式要重算一次（慢電腦五十到八十毫秒）：在還沒亮出來的時候先算掉，不和第一格 3D 擠在一起 */
  await prime();
  const needPicNow = !early || S.u > plan.from + (plan.at(0) - plan.from) * .3;
  if (needPicNow) await warmBalls;
  if (SOFT) await window.__TURN__?.gate?.();
  if (SOFT && early && !less) intro = { t: 0, k: 0, a: 0, dew: 0 };
  show();
  const clock = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  /* 2027-01-01 載入圓環（turn/load.js）擋著的時候，把原本亮出來以後才慢慢做的事全部做完，再把整條河先走一遍：打開以後滑下去，每一段都已經畫過一次 */
  const LOAD = window.__LOAD__?.up && !SOFT ? window.__LOAD__ : null;
  if (LOAD) {
    const t0 = performance.now(), room = ms => performance.now() - t0 < ms && LOAD.up && !lost, most = (p, ms) => Promise.race([Promise.resolve(p).catch(e => console.warn("準備：", e?.message || e)), new Promise(r => setTimeout(r, ms))]);
    LOAD.step(.62); const far = ["sea", "gulls"].map(k => valley.later(k)); await most(warmBalls, 1500);
    for (const k of ["both", "open"]) if (room(4000)) await most(balls.kind(k).ready(renderer).then(async () => { const p = balls.kind(k), T = balls.tile; if (lost) return; p.draw(renderer, post.tiny()); renderer.setRenderTarget(null); if (k === "both") { await breathe(); T.viewport.set(0, 0, 2, 2); T.scissor.set(0, 0, 2, 2); T.scissorTest = true; p.draw(renderer, T); renderer.setRenderTarget(null); } await breathe(); late[k] = k === "both" ? 1 : true; }), 2500);
    LOAD.step(.70);
    for (const m of far) if (room(5500)) await most(m.then(m => m?.object && touch(m.object)), 3000);
    LOAD.step(.78);
    if (!S.fix && !Q.has("hold")) { const end = n + 1, steps = end * 2, t1 = performance.now(); S.fix = true; for (let i = 0; i <= steps && performance.now() - t1 < 2600 && room(8500); i++) { S.q = S.p = i / 2; S.target = S.u = pace(S.q); S.vp = 0; step(performance.now(), true); await frame(); LOAD.step(.78 + .16 * i / steps); } S.fix = null; await quiet(); S.q = page.where(); S.p = early ? 0 : S.q; S.target = pace(S.q); S.u = early ? plan.from : S.target; S.vp = 0; S.time = FIRST; show(); }
    for (let i = 0; i < n && room(9000); i++) if (!cells[i]) await most(mini(i), 400);
    LOAD.step(.97);
  }
  await frame(); page.warm(false); await frame(); S.ready = true; ready_(); root.dataset.ivPerf = `${tier}:${Math.round(performance.now())}ms`; page.load(1);
  /* 2026-12-29 亮出來以後不凍住（index3 的做法）：還沒輪到的準備工作排成一列，一次只做一件；每一件開始之前先確定手停著、顯示卡真的空著（丟一面小旗子，連續三次馬上回來）。
     開一張新畫布、問著色器編好了沒，瀏覽器都要停在原地等顯示卡回答；它正忙的時候問，河面、文字、滾動就全部停住。所以是看它忙不忙，不是看過了幾秒 */
  const nap = ms => new Promise(r => setTimeout(r, ms)), lull = async (hand = true, most = 1e9) => { const end = performance.now() + most; for (let ok = 0; ok < 3 && performance.now() < end && !lost;) { await frame(); if (doc.hidden || hand && (!S.here && !S.fix && S.open < 0 || S.vp || S.dir || S.away)) { ok = 0; await nap(90); continue; } const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t = performance.now(); if (!f) return; gl.flush(); let done = false; for (let i = 0; i < 40 && !(done = gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED); i++) await frame(); gl.deleteSync(f); ok = done && performance.now() - t < beat * 2.6 ? ok + 1 : 0; } };
  let last = Promise.resolve(); const line = (job, hand, most) => last = last.then(() => lull(hand, most)).then(job).catch(e => console.warn("準備：", e?.message || e)); window.__FI_LINE__ = line; window.__FI_LULL__ = () => lull(false, 500);
  /* 「清水變成圖」「點開」的著色器：亮出來以後馬上在背景編(交出去就好,不用等手停);編好先畫兩點,才開始用 */
  for (const k of ["both", "open"]) if (!late[k]) balls.kind(k).ready(renderer).then(() => lull(false, 1500)).then(async () => { const p = balls.kind(k), T = balls.tile; if (lost) return; p.draw(renderer, post.tiny()); renderer.setRenderTarget(null); if (k === "both") { await frame(); T.viewport.set(0, 0, 2, 2); T.scissor.set(0, 0, 2, 2); T.scissorTest = true; p.draw(renderer, T); renderer.setRenderTarget(null); } await frame(); late[k] = k === "both" ? .001 : true; }).catch(e => { console.warn("準備：", e?.message || e); late[k] = k === "both" ? 1 : true; });
  /* 外海、海鷗:開場看不到,亮出來以後再載;走到最後一段之前一定在 */
  for (const k of ["sea", "gulls"]) if (!valley.parts[k]) line(async () => { const m = await valley.later(k); await lull(false, 900); if (m?.object) await touch(m.object); }, false, 400);
  page.ready(line);

  /* 換頁（page-change.js）：水滴邊緣要這一格的畫面；水滴長大的時候河還在流（慢一點的顯示卡先停住），整個蓋住才不畫；從瀏覽器的記憶裡回來就從頭開始 */
  window.__FI_SNAP__ = () => { step(step.was); return canvas; };
  addEventListener("fi-change", e => { const k = e.detail.state; S.away = k === "covered" || k === "going" && !fine; });
  window.__FI_AGAIN__ = async hash => { S.open = S.want = -1; S.k = S.dir = 0; S.swap = S.fix = null; page.reset(hash); S.q = page.where(); S.p = S.q; S.u = S.target = pace(S.q); S.vp = 0; S.time = FIRST; S.away = false; await first(); step(performance.now(), true); };

  /* 捲的時候常常來不及（三成五以上的格子超過 22 毫秒；手機省電模式、螢幕本來就只給 30 格的，跟它自己最快的時候比）：把點數往下降；降的那一下會頓，所以等手停下來才換。只降不升，不會忽大忽小（和首頁同一套） */
  const slow = { n: 0, bad: 0, half: 0, cuts: 0, due: false }, clear = () => { slow.n = slow.bad = slow.half = 0; }, less1 = () => { slow.due = false; lighter *= .84; resize(); step(step.was); clear(); };
  const pulse = { q: null, n: 0, ms: 0, seen: 0 };
  function sense(draw) { if (!clock || pulse.q || ++pulse.n % 5) return draw(); const q = pulse.q = gl.createQuery(); gl.beginQuery(clock.TIME_ELAPSED_EXT, q); draw(); gl.endQuery(clock.TIME_ELAPSED_EXT); }
  function govern(d, idle) { tick(d); if (slow.due && idle) return less1(); if (d > 200) return clear(); if (idle || d < 1) return; slow.n++; if (d > Math.max(22.5, best * 1.35)) slow.bad++; if (d > beat * 1.6) slow.half++; if (slow.n < 90) return; const r = slow.bad / slow.n, h = slow.half / slow.n; clear();
    if (r > .35 && slow.cuts < 3 && !(S.gpuMs && Math.max(...S.gpuMs) > 0 && Math.max(...S.gpuMs) < 5)) { slow.cuts++; slow.due = true; } if (slow.due && r > .75) less1(); }

  /* 停著的時候一秒畫 30 張；開著選單、整頁看不到的時候不畫 */
  const rest = { ms: 0, at: 0, on: Q.get("rest") !== "0" }; let seen = 0;
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = setTimeout(() => page.plain(), 4000); }); canvas.addEventListener("webglcontextrestored", () => { const i = Math.floor(S.q) - 1, id = i < 0 ? "" : stops[i]?.id || "close"; if (id) history.replaceState(history.state, "", "#" + id); location.reload(); });
  function heedHigh() { const q = pulse.q; if (!q || !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return; const ms = gl.getParameter(clock.GPU_DISJOINT_EXT) ? 0 : gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); pulse.q = null; if (ms <= 0) return; pulse.seen++; pulse.ms = pulse.ms ? pulse.ms + (ms - pulse.ms) * .25 : ms; S.gpuMs = [+pulse.ms.toFixed(2)];
    if (pulse.seen === 22 && pulse.ms > 13 && slow.cuts < 1) { slow.cuts++; slow.due = true; if (fine) try { localStorage.setItem("iv-slow", gpu); } catch { } } }
  if (!Q.has("hold")) { const loop = t => { requestAnimationFrame(loop); if (doc.hidden || lost || page.held || S.away || S.covered && S.drawn && !S.dir && !S.swap) { if (doc.hidden) S.drawn = false; step.was = t; seen = t; return; } const d = t - seen; seen = t; const still = S.here && S.calm && !S.dir && !S.swap && S.open < 0 && page.heading() === S.s; rest.ms = rest.on && still ? rest.ms + Math.min(d, 50) : 0; const idle = rest.ms > 700; if (idle && t - rest.at < 26) return; rest.at = t; rest_ = idle; if (clock && pulse.seen < 24 && !Q.has("gpu")) { sense(() => step(t)); heedHigh(); } else step(t); govern(d, idle); }; requestAnimationFrame(t => { step.was = seen = t; loop(t); }); }
  if (SOFT) window.__TURN__?.parts?.(ENTER.ui, ENTER.end); requestAnimationFrame(page.live);
  setTimeout(() => { for (let i = 0; i < n; i++) line(() => cells[i] || mini(i), false); }, 2600);
}
/* 圖在另一條執行緒抓、解開、縮好（2560 的大圖縮一次要幾十毫秒，在這裡做，捲到一半會頓一下）。近處要用的那顆用正常優先順序抓，遠處預抓的才降成 low */
const GRAB = async (url, w, hi) => { const r = await fetch(url, hi ? {} : { priority: "low" }); if (!r.ok) throw new Error(url + " " + r.status); const o = { premultiplyAlpha: "none", colorSpaceConversion: "none" }; let b = await createImageBitmap(await r.blob(), o); if (w && b.width > w) { const s = await createImageBitmap(b, { ...o, resizeWidth: w, resizeQuality: "high" }); b.close(); b = s; } return b; };
function pictures() {
  let W = null, n = 0, off = false, t = 0; const jobs = new Map(), rest = () => { clearTimeout(t); if (!jobs.size) t = setTimeout(() => { W?.terminate(); W = null; }, 2000); }, fail = () => { off = true; W?.terminate(); W = null; for (const [ok, no, u, w, hi] of jobs.values()) GRAB(u, w, hi).then(ok, no); jobs.clear(); };
  const open = () => { try { const src = URL.createObjectURL(new Blob([`const f=${GRAB};onmessage=e=>{const[i,u,w,hi]=e.data;f(u,w,hi).then(b=>postMessage([i,b],[b]),x=>postMessage([i,null,String(x&&x.message||x)]))}`], { type: "text/javascript" })); W = new Worker(src); setTimeout(() => URL.revokeObjectURL(src), 9000); W.onerror = e => { e.preventDefault(); fail(); }; W.onmessage = e => { const [i, b, x] = e.data, j = jobs.get(i); jobs.delete(i); if (j) b ? j[0](b) : j[1](new Error(x)); rest(); }; } catch { off = true; } };
  return (url, w = 0, hi = false) => { const u = new URL(url, document.baseURI).href; if (!off && !W) open(); return off ? GRAB(u, w, hi) : new Promise((ok, no) => { clearTimeout(t); jobs.set(++n, [ok, no, u, w, hi]); W.postMessage([n, u, w, hi]); }); };
}
