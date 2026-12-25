/* 四條河到外海：捲動、鏡頭、光（2026-12-25）
   滾輪只推「路程 0–1」；鏡頭（route.js）、光池、名字、圓點、標題都由路程決定，往回滾就原路退回。
   網址參數：?look=blend|gold|brand（外觀）、?q=high|mid|low（畫質）、?p=0.55（直接到某個位置）、?panel=1（打開調整面板） */
import * as THREE from "three";
import { createLand, PASSES, feed, frame } from "./land.js";
import { createPost } from "./post.js";
import { createRoute, KEYS } from "./route.js";
import { createUnder, AIR } from "./under.js";
import { createDrop } from "./drop.js";
import { hand } from "../hand.js";
import { createRipple } from "./ripple.js";
import { sound, where } from "./sound.js";
import { CHAPTERS, PLACES, NAMES, BAY, LOOKS } from "./data.js";

const Q = new URLSearchParams(location.search), $ = id => document.getElementById(id), V3 = THREE.Vector3;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, near = (dt, k) => 1 - Math.exp(-dt * k);
const less = matchMedia("(prefers-reduced-motion: reduce)").matches, chapter = id => CHAPTERS.find(c => c.id === id);

/* 一個鏡頭：位置 x y z、方向 yaw pitch、焦點多遠 far、視角 fov、白天 day、四周模糊 blur、讓位 side、光池 px pz pr、山道的光 first、爬升時乾淨的空氣 air */
const wide = createRoute(), tall = createRoute(KEYS.map(k => ({ ...k, ...k.tall })), [.55, .08]), way = () => innerWidth < innerHeight ? tall : wide;
const pose = o => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, far: 40, fov: 40, day: 1, blur: 1, side: 0, px: 0, pz: 0, pr: 30, first: 0, air: 0, ...o }), FIELDS = Object.keys(pose());
const blend = (a, b, t, o) => { for (const k of FIELDS) o[k] = mix(a[k], b[k], t); o.yaw = a.yaw + ((b.yaw - a.yaw + Math.PI * 3) % (Math.PI * 2) - Math.PI) * t; return o; };

/* ---------- 開始 ---------- */
const canvas = $("land"), opts = { canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" };
const S = { p: 0, target: 0, look: "blend", v: { ...LOOKS.blend }, explore: false, chapter: null, places: "off", focus: null, ready: false, frames: 0, hush: 0, vp: 0 };
window.__CM__ = { S, route: wide, THREE };

async function start() {
  /* 河谷還沒載好就往下捲：先記住，載好就自己浮上去（隔太久就不算） */
  let touchY = 0; const early = e => { if (S.ready) return; const d = e.type === "wheel" ? e.deltaY : e.type === "touchstart" ? (touchY = e.touches[0].clientY, 0) : e.type === "touchmove" ? touchY - e.touches[0].clientY : ["ArrowDown", "PageDown", " "].includes(e.key) ? 9 : 0; if (Math.abs(d) > 4) { S.want = d > 0 ? .0138 : 0; S.wantAt = performance.now(); } }, EARLY = ["wheel", "touchstart", "touchmove", "keydown"]; EARLY.forEach(k => addEventListener(k, early, { passive: true }));
  const renderer = new THREE.WebGLRenderer(opts); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = true; renderer.setClearColor(0x0d1b29, 1); renderer.info.autoReset = true;
  const dbg = renderer.getContext().getExtension("WEBGL_debug_renderer_info"), gpu = dbg ? renderer.getContext().getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "", small = Math.min(innerWidth, innerHeight) < 760 && matchMedia("(pointer: coarse)").matches;
  const tier = Q.get("q") || (small ? "low" : /Intel|UHD|Iris|Microsoft Basic|SwiftShader|Mali|Adreno [1-6]/i.test(gpu) ? "mid" : "high");
  let ui = null, edge = null; const on = { jump: id => hand.jump(id), pick: id => goTo((chapter(id) || chapter("perspective")).at), explore: v => explore(v), hover: id => { S.hover = id; }, dial: (k, v) => dial(k, v), look: n => look(n), begin: () => { if (under && !under.dry) under.S.clock = 0; }, replay: () => hand.jump("core"), sound };
  try { ui = (await import("./ui.js")).createUI(on); } catch (e) { console.warn("介面還沒載入：", e.message); } edge = ui?.edge || null; S.miss = ui?.setMiss;
  /* 水下先開：場景小、一兩秒就好；河谷在後面載，載好之前先在水下待著（這時往下捲會記住，一載好就浮上去） */
  const post = createPost(renderer, tier === "high" ? 4 : tier === "mid" ? 2 : 0), cam = new THREE.PerspectiveCamera(40, 1, .12, 1400); let under = null, drop = null, land = null, got = 0;
  const deepFirst = Q.get("under") !== "0" && !Q.has("p"), wade = createUnderSafe(), calm = () => S.wading && !S.want ? frame() : null, fine = tier === "high" && Q.get("fine") !== "0", landing = createLand({ renderer, tier, fine, knoll: Q.get("fine") !== "0", calm, gate: () => deepFirst ? wade.then(u => u && ui?.opened) : null, onLoad: f => { got = f; if (!S.wading) ui?.setLoad(f * .94); else ui?.setWait?.(f); } });
  async function createUnderSafe() { if (Q.get("under") === "0") return null; try { return await createUnder({ tier, phone: small, copy: document.querySelector('.cm-title[data-id="deep"]'), dropAt: out => drop ? drop.inWater(out, under, cam) : 0 }); } catch (e) { console.warn("水下沒有載入，直接從河面開始：", e); return null; } }
  if (deepFirst) { under = await wade; if (under) { S.wading = true; let was = 0; const wait = t => { if (!S.wading) return; const dt = Math.min(.05, (t - was) / 1000 || 0); was = t; if (!document.hidden) { under.step(dt, !less); S.frames++; if (S.frames === 2) { ui?.setLoad(1); ui?.setReady(); document.documentElement.dataset.cm = "water"; } ui?.setProgress(0, 0); if (S.chapter !== "deep") { S.chapter = "deep"; ui?.setChapter("deep"); } } requestAnimationFrame(wait); }; requestAnimationFrame(wait); } }
  land = await landing; if (fine) post.fin.u.uCrisp.value = .55; under ||= await wade; if (S.wading) await ui?.opened; const ground = (x, z) => Math.max(0, land.heightAt(clamp(x, -127, 127), clamp(z, -127, 127))) * S.v.relief;
  const onLand = Q.get("names") === "1", fonts = Promise.all([document.fonts.load('400 40px "DM Sans"'), document.fonts.load('500 40px "Noto Sans TC"', "知識科技企業人才資本")]).catch(() => 0);   /* 躺在地上的五組大字預設不放（?names=1 才放）；字型還是先載，下面的標題要用 */
  if (onLand) { await fonts; for (const n of NAMES) { land.addName(n); await calm(); } }
  try { drop = createDrop({ land, post, tier }); } catch (e) { console.warn("水滴沒有做成：", e); }

  /* 這個螢幕一格幾毫秒：載入的時候就開始數（取比較快的那兩成，忙的時候也不會數錯） */
  let beat = 16.7; const gaps = []; function tick(d) { if (d < 3 || d > 40 || gaps.push(d) < 60) return; const b = gaps.sort((x, y) => x - y)[12]; gaps.length = 0; if (b < beat - .4 || b > beat + 3) beat = S.beat = +b.toFixed(2); }
  if (!Q.has("hold")) { let l = 0; const f = t => { if (S.ready) return; tick(t - l); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); }

  /* 外觀與調整 */
  let sunTimer = 0;
  function dial(k, v) { if (!S.ready) return; S.v[k] = v; apply(); }
  function look(n) { if (!LOOKS[n] || !S.ready) return; S.look = n; S.v = { ...LOOKS[n] }; apply(); ui?.setLook(S.v, n); }
  function apply() { const v = S.v, U = land.U; U.uSun.value = v.sun; U.uPool.value = v.pool; U.uRelief.value = v.relief; U.uRock.value = v.rock; U.uGreen.value = v.green; U.uSat.value = v.sat; U.uDetail.value = v.detail; U.uRiver.value = v.river; Object.assign(land.state, { warm: v.warm, blue: v.blue, mist: v.mist }); post.fin.u.uBlue.value = v.blue * .8; post.fin.u.uWarm.value = v.warm * .7;
    if (land.sun.az !== v.sunAz || land.sun.el !== v.sunEl) { land.sun.az = v.sunAz; land.sun.el = v.sunEl; if (S.ready) { clearTimeout(sunTimer); sunTimer = setTimeout(() => land.bakeSun(), 90); } else S.sunDirty = true; } }
  if (LOOKS[Q.get("look")]) S.look = Q.get("look"); S.v = { ...LOOKS[S.look] }; apply(); if (S.sunDirty) await land.bakeSun();

  /* 尺寸：最多 1.25 倍、約 330 萬點 */
  let W = 0, HH = 0, road = wide, lighter = 1, roomy = false; function resize() { W = innerWidth; HH = innerHeight; road = way(); const max = tier === "high" || roomy ? 3.3e6 : tier === "mid" ? 1.9e6 : 1.2e6, r = Math.min(devicePixelRatio || 1, tier === "low" ? 1.5 : 1.25, Math.sqrt(max / (W * HH))) * lighter; renderer.setPixelRatio(r); renderer.setSize(W, HH, false); post.size(Math.round(W * r), Math.round(HH * r)); cam.aspect = W / HH; edge?.resize(); under?.resize(); }
  resize(); addEventListener("resize", () => hand.on ? hand.stale = true : resize());

  /* 跳到某一章：隔壁站沿原路走；遠的從空中過去，弧線高過底下的山；整片水蓋著的時候直接換 */
  const now = pose(), want = pose(), from = pose(), tmp = pose(); let fly = null, dive = false, auto = null, after = null;   /* after：浮出水面之後還要去的地方；-1 是飛回河面之後沉回水下 */
  function goTo(p) { auto = after = null; const deep = p < 0; if (under && !S.explore) { const low = S.p < .02 && !fly;
      if (hand.over(edge) && deep) { S.p = S.target = 0; fly = null; under.set(0); S.hush = time + .7; return; }                               /* 整片海蓋著：底下直接換成水下 */
      if (!under.dry || under.moving) { if (deep) { S.target = 0; under.push(-1); return; } if (p > .03) after = p; under.push(1); return; }   /* 在水下：先浮上來，再過去 */
      if (deep && low) { S.target = 0; under.push(-1); return; } if (deep) after = -1; } else if (under && deep) after = -1;   /* 自由探索中按水下：先飛回河面 */
    p = Math.max(0, p); const wet = hand.over(edge), was = dive ? -9 : fly ? fly.a != null ? along() : -9 : S.p, d = Math.abs(p - was), orbiting = S.explore, v = run.q, w = { ...run };   /* 還在飛的時候又點別章：從鏡頭真正在的地方接下去，帶著原本的速度 */ if (orbiting) explore(false, true); S.p = S.target = p; fly = null; dive = false; if (less || wet) return; if (p > .995) { dive = true; return; }   /* 去外海：鏡頭留在原地，水蓋滿了才換 */
    if (!orbiting && d < (Math.max(p, was) < .375 ? .21 : .17)) { fly = { t: 0, ms: 1100 + 13000 * d, a: was, b: p, v, way: way2(was, p) }; return; } Object.assign(from, now); fly = arc(from, road.at(p, tmp)); fly.w = w; }
  /* 沿路飛的快慢照「畫面動了多少」分配，不照路的刻度：按下去馬上動，中間不會突然衝，到站慢慢停 */
  const PA = pose(), PB = pose(); function way2(a, b) { const n = 72, s = new Float32Array(n + 1); road.at(a, PA); for (let i = 1; i <= n; i++) { road.at(mix(a, b, i / n), PB); s[i] = s[i - 1] + Math.hypot(PB.x - PA.x, PB.y - PA.y, PB.z - PA.z) / Math.max(2, PA.far) + Math.abs(PB.yaw - PA.yaw) + Math.abs(PB.pitch - PA.pitch) + 1e-5; Object.assign(PA, PB); } return s; }
  const there = e => { const s = fly.way, n = s.length - 1, w = e * s[n]; let i = 0; while (i < n - 1 && s[i + 1] < w) i++; return mix(fly.a, fly.b, (i + (w - s[i]) / (s[i + 1] - s[i])) / n) + (S.p - fly.b) * e; };
  const along = () => { if (fly?.a == null) return S.p; const k = fly.t; return clamp(there(k * k * (3 - 2 * k)) + fly.v * coast()); }, coast = () => { const s = fly.t * fly.ms / 1000; return s * Math.exp(-6 * s) * (1 - fly.t); }, run = { q: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };   /* 現在在路上的哪裡；起飛時把原本的速度慢慢收掉；每秒走多少 */
  function arc(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z); let hop = d * .10; for (let i = 1; i < 32; i++) { const e = i / 32, x = mix(a.x, b.x, e), z = mix(a.z, b.z, e); let g = 0; for (let k = 0; k < 9; k++) g = Math.max(g, ground(x + (k % 3 - 1) * 3, z + ((k / 3 | 0) - 1) * 3)); hop = Math.max(hop, (g + 4 - mix(a.y, b.y, e)) / hump(e)); } return { t: 0, ms: 1250 + Math.min(1500, d * 13), hop }; }
  const hump = e => 1 - (2 * e - 1) ** 4, soft = k => k * k * k * (k * (k * 6 - 15) + 10);

  /* 自由探索：拖曳旋轉、滾輪縮放、右鍵移動；範圍停在有地形的地方 */
  const orb = { az: 0, pol: .8, d: 90, x: 0, z: 0, to: { az: 0, pol: .8, d: 90, x: 0, z: 0 } };
  function explore(v, silent) { if (v === S.explore) return; auto = null; if (v) after = null; dive = false; if (v && under && !under.dry) under.set(1); S.explore = v; Object.assign(from, now); if (v) { const pol = Math.max(.12, -now.pitch), d = clamp(now.y / Math.sin(pol), 20, 118), r = Math.cos(pol) * d; orb.az = orb.to.az = -now.yaw; orb.pol = pol; orb.d = d; orb.x = now.x + Math.sin(now.yaw) * r; orb.z = now.z - Math.cos(now.yaw) * r; Object.assign(orb.to, { pol, d, x: orb.x, z: orb.z }); } if (!silent) fly = { t: 0, ms: less ? 1 : 1100, hop: 0 }; ui?.setExplore(v); }
  /* 地形只做到南邊 z 128：畫面四周打在地上的點，最南的那一點離看的中心多遠 */
  const RAYS = [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, .55], [1, .55], [0, 1]];
  function south(az, pol, d) { const c = Math.cos(pol), s = Math.sin(pol), n = Math.tan(cam.fov * Math.PI / 360), y = s * d; let m = Math.cos(az) * c * d; for (const [i, k] of RAYS) { const dy = -s + k * n * c, t = dy < -.1 ? y / -dy : 0; if (t) m = Math.max(m, (c * d - (c + k * n * s) * t) * Math.cos(az) - i * n * cam.aspect * t * Math.sin(az)); } return m; }
  function orbit(dt, o) { const t = orb.to, k = near(dt, 7); t.d = clamp(t.d, 20, 118); t.pol = clamp(t.pol, mix(mix(.44, .30, ss(20, 60, t.d)), .74, .5 - .5 * Math.cos(t.az)), 1.35); t.x = clamp(t.x, -88, 88); t.z = clamp(t.z, -86, Math.min(82, 124 - south(t.az, t.pol, t.d))); for (const n of ["az", "pol", "d", "x", "z"]) orb[n] += (t[n] - orb[n]) * k;
    const r = Math.cos(orb.pol) * orb.d; o.x = orb.x + Math.sin(orb.az) * r; o.z = orb.z + Math.cos(orb.az) * r; o.y = Math.max(Math.sin(orb.pol) * orb.d, ground(o.x, o.z) + 2.2); o.yaw = -orb.az; o.pitch = -Math.atan2(o.y, r); o.far = Math.hypot(o.y, r); o.fov = 36; o.day = 1; o.blur = 1; o.side = 0; o.px = orb.x; o.pz = orb.z; o.pr = S.v.poolSize + orb.d * .12; return o; }

  /* 輸入 */
  const STEP = .0138; addEventListener("wheel", e => { if (hand.on || hand.busy) return; if (e.target.closest?.("[data-scroll]")) return; if (e.ctrlKey) return; e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1); if (S.explore) { orb.to.d *= Math.exp(clamp(d, -260, 260) * .0011); return; } push(clamp(d, -360, 360) / 120 * STEP); }, { passive: false });
  let nudge = 0, nudgeT = 0; const meant = d => { const t = performance.now(); if (t - nudgeT > 320 || nudge * d < 0) nudge = 0; nudgeT = t; nudge += d; return Math.abs(nudge) > .0042; };   /* 觸控板輕輕碰到不算，要真的捲才升水或下沉 */
  function push(d) { if (!S.ready) return; auto = null; if (under && !S.explore) { if (after) { if (d < 0) return; after = null; } if (under.S.to < 1 || under.moving) { if (meant(d)) under.push(d > 0 ? 1 : -1); if (d > 0) S.target = clamp(S.target + d * .35, 0, .04); else S.target = 0; return; } if (d < 0 && S.target <= .006 && S.p < .012) { if (meant(d)) { S.target = 0; under.push(-1); } return; } } S.target = clamp(S.target + d); if (dive && S.target < .995) { dive = false; Object.assign(from, now); fly = arc(from, road.at(S.target, tmp)); } }   /* 去外海的水還沒蓋滿就往回捲：飛回路上 */
  addEventListener("keydown", e => { if (hand.on || hand.busy) return; if (e.target.closest?.("input,textarea,[data-scroll]")) return; const k = { ArrowDown: .03, ArrowUp: -.03, PageDown: .08, PageUp: -.08, " ": e.shiftKey ? -.08 : .08 }[e.key]; if (k) { e.preventDefault(); push(k); } else if (e.key === "Home") goTo(under ? -1 : 0); else if (e.key === "End") hand.jump("contact"); });
  const pts = new Map(); let pinch = 0;
  canvas.addEventListener("pointerdown", e => { pts.set(e.pointerId, [e.clientX, e.clientY, e.button]); canvas.setPointerCapture(e.pointerId); }); const up = e => { pts.delete(e.pointerId); pinch = 0; }; canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); canvas.addEventListener("contextmenu", e => S.explore && e.preventDefault());
  canvas.addEventListener("pointermove", e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1], t = orb.to; p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && S.explore) t.d *= pinch / d; pinch = d; return; }
    if (S.explore) { if (p[2] === 2 || e.shiftKey) { const s = orb.d * .0011, c = Math.cos(orb.az), n = Math.sin(orb.az); t.x += (-dx * c - dy * n) * s; t.z += (dx * n - dy * c) * s; } else { t.az -= dx * .0042; t.pol += dy * .0034; } } else if (e.pointerType === "touch") push(-dy / HH * .16); });

  /* 往前滑：速度自己也慢慢變，起步和停下都沒有一頓；從水下升上來的最後三成就開始滑，不會先停再衝 */
  function glide(dt) { if (S.p === S.target) { S.vp = 0; return; } const g = S.v.glide, open = under && !S.explore && !under.dry && under.S.to > 0 ? ss(.70, 1, under.S.t) : 1; S.vp += ((S.target - S.p) * g * open - S.vp) * near(dt, Math.max(13, g * 4.4)); S.p = clamp(S.p + S.vp * dt); if (Math.abs(S.target - S.p) < 2e-5 && Math.abs(S.vp) < 4e-4) { S.p = S.target; S.vp = 0; } }

  /* 每一格 */
  const v = new V3, was = { q: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }; let last = 0, time = 0, free = null;
  function step(t, force) {
    const dt = force ? 1 / 60 : Math.min(.05, (t - last) / 1000 || 0); last = t; time += dt; if (auto) { auto.t += dt; const k = clamp((auto.t - .9) / auto.sec); S.target = auto.to * (k * k * (3 - 2 * k)); if (k >= 1) auto = null; } glide(dt);
    if (fly) { fly.t = Math.min(1, fly.t + dt * 1000 / fly.ms); } const e = fly ? soft(fly.t) : 1;
    const q0 = along(); if (S.explore) orbit(dt, want); else { road.at(q0, want); road.at(Math.min(1, S.p + .01), tmp); want.px = tmp.px; want.pz = tmp.pz; want.pr = tmp.pr * S.v.poolSize / 34; }   /* 光比鏡頭早一點點到 */
    want.first = S.explore ? 0 : 1 - ss(.405, .49, q0); want.air = S.explore ? 0 : 1 - ss(.50, .56, q0);   /* 光也跟著飛過去，跳頁那一下不會突然變亮 */
    sunTour(dt, want); if (dive && !hand.over(edge)) Object.assign(want, now); else dive = false;
    if (free) Object.assign(now, free, { first: want.first, air: want.air }); else if (fly && fly.a == null) { blend(from, want, e, now); now.y += fly.hop * hump(e); if (fly.w) { const c = coast(); for (const k of ["x", "y", "z", "yaw", "pitch"]) now[k] += fly.w[k] * c; } } else Object.assign(now, want);
    if (dt > 0) { for (const k of ["x", "y", "z", "yaw", "pitch"]) { run[k] = Math.abs(now[k] - was[k]) < 6 ? (now[k] - was[k]) / dt : 0; was[k] = now[k]; } run.q = Math.abs(q0 - was.q) < .04 ? (q0 - was.q) / dt : 0; was.q = q0; } if (fly && fly.t >= 1) fly = null; if (after != null && !fly && under) { if (after < 0) { if (S.p < .004) { after = null; under.push(-1); } } else if (under.dry) { const p = after; after = null; goTo(p); } }
    const wet = under && !S.explore && !under.dry; if (under && under.S.on) { under.k = now.y / AIR; under.step(dt, !less); if (wet) { if (!under.S.to && S.p > .012 * ss(.72, 1, under.S.t)) { S.p = .012 * ss(.72, 1, under.S.t); S.vp = 0; } under.camera(now); } }
    cam.position.set(now.x, wet ? now.y : Math.max(now.y, ground(now.x, now.z) + (S.explore ? .9 : .3)), now.z); cam.rotX = now.pitch; const c = Math.cos(now.pitch), narrow = cam.aspect < 1.2; cam.fov = clamp(now.fov * S.v.fov / 36 * (narrow ? mix(1.55, 1, clamp((cam.aspect - .45) / .75)) : 1), 14, 84); cam.lookAt(v.set(Math.sin(now.yaw) * c, Math.sin(now.pitch), -Math.cos(now.yaw) * c).add(cam.position));
    if (now.side > .001 && W > HH * 1.1) cam.setViewOffset(W, HH, -now.side * W * .5, 0, W, HH); else if (now.side > .001) cam.setViewOffset(W, HH, 0, now.side * HH * 1.1, W, HH); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();   /* 卡片在左邊就往右讓、在下面就往上讓 */
    /* 光 */
    land.state.day = now.day; land.state.first = now.first; land.mood(); land.U.uPoolC.value.set(now.px, now.pz, now.pr); land.U.uFogNear.value = now.far * .8; land.U.uFogK.value = mix(.0125, .0050, ss(6, 70, now.y)) * (1 - .4 * ss(2, 9, now.y) * now.air);   /* 爬出山谷那一段，空氣要乾淨 */
    const f = post.fin.u; f.uTilt.value = S.v.tilt * now.blur; f.uFocus.value = now.far; f.uBand.value = mix(.55, .10, ss(4, 60, now.y)); f.uVig.value = mix(.42, .60, ss(4, 40, now.y)); f.uExp.value = mix(1.06, 1.0, now.day);
    names(dt); if (!S.warm) markers(); land.update(cam, time); land.props.update(cam, S.v, HH); drop?.update({ dt, time, cam, now, p: S.p, q: q0, road, under, wet, W, HH, explore: S.explore }); S.shut = hand.over(edge) && !S.explore ? (S.shut || 0) + dt : 0; if (!(wet && under.covered || S.shut > 1.4) || S.warm) post.draw(   /* 海蓋滿了就不用再畫底下的山；多畫一秒，左邊的小圖才抄得到海 */
      land.scene, cam, wet && (under.lay(cam, time) || S.warm) ? under.film : null); if (ripple && ui && (S.warm || S.places === "all" || ripple.alive)) ripple.draw(dt, cam, W, HH, S.v, ui.ringOf, ui.headBox(), S.focus, S.hover, S.warm);   /* 圖示的波紋，畫在最上面 */ S.frames++; words(); where(wet && under.y < -.1 ? "deep" : S.p > .94 && !S.explore ? "sea" : now.y > 12 ? "sky" : "river");
  }

  /* 到俯視圖時：陽光依序照過五塊高地，照到哪一塊，名字就浮出來，標題裡同一個詞跟著變冰藍；最後光停在四條河出海的海灣 */
  const SUNS = NAMES.filter(n => n.map).map(n => n.sun), tour = { t: 0, u: 0, sec: 4.4 }, word = (() => {
    const el = document.querySelector('.cm-title[data-id="perspective"] p'); if (!el) return []; const list = [...NAMES.filter(n => n.map).map(n => n.word), "恒灝"]; el.innerHTML = el.textContent.replace(new RegExp(list.join("|"), "g"), m => `<i data-w="${m}" style="font-style:normal;transition:color .55s ease">${m}</i>`); return list.map(m => el.querySelector(`[data-w="${m}"]`)); })();
  function sunTour(dt, o) {
    if (S.p < .465 && !S.explore) tour.t = 0; else if (S.p > .612 || S.explore) tour.t = 1; else if (!fly && S.p > .505 && tour.t < 1) tour.t = Math.min(1, tour.t + dt / tour.sec);
    const n = SUNS.length, u = tour.u = tour.t * (n + 1.15), k = ss(.49, .515, S.p) * (1 - ss(.585, .612, S.p)); if (k > 0 && !S.explore) { const i = Math.min(n, Math.floor(u)), f = i >= n ? 1 : ss(.42, 1, u - i), a = SUNS[Math.min(i, n - 1)], b = i >= n - 1 ? BAY : SUNS[i + 1]; ["px", "pz", "pr"].forEach((q, j) => { o[q] = mix(o[q], i >= n ? BAY[j] : mix(a[j], b[j], f), k); }); }
    word.forEach((el, i) => { const lit = S.explore ? i === n : i < n ? u > i + .12 && u < i + 1.02 : u > n + .1; if (el && el.lit !== lit) { el.lit = lit; el.style.color = lit ? "#9fdcec" : ""; } }); }

  /* 名字：遠景的五塊高地、近景的河。有一頭在畫面外的就不寫（直的手機） */
  const A = Object.fromEntries(NAMES.map(n => [n.id, 0]));
  function names(dt) { if (!onLand) return; const map = S.explore ? ss(40, 62, now.y) : ss(.485, .545, S.p) * (1 - ss(.605, .632, S.p)), low = S.explore ? 1 - ss(38, 56, now.y) : 0; let mi = 0;
    for (const n of NAMES) { let a, k = 1; if (n.map) { const u = tour.u - mi++; k = S.explore ? 1 : clamp(u * 1.6); a = map * ss(0, .5, k) * mix(1, .72, ss(1, 1.6, u)); } else a = S.explore ? low : ss(n.show[0], n.show[0] + .022, S.p) * (1 - ss(n.show[1] - .02, n.show[1], S.p));
      if (a > 0 && [0, 2].some(i => Math.abs(v.set(n.line[i][0], 5, n.line[i][1]).project(cam).x) > .97)) a = 0; A[n.id] += (a - A[n.id]) * near(dt, 9); land.setName(n.id, A[n.id] * .92, k); } }

  /* 圓點：只有搬動，不讀版面 */
  const M = PLACES.map(p => ({ ...p, y: Math.max(0, land.heightAt(p.x, p.z)) + (p.lift ?? 1.1) }));
  const ripple = Q.get("ripple") === "0" ? null : createRipple(renderer, M, less, post.main.texture);
  function markers() { const all = S.explore || S.p > .515 && S.p < .925 && (tour.u > SUNS.length + .05 || S.p > .612), mode = all ? "all" : "off"; if (mode !== S.places) { S.places = mode; ui?.setPlaces(mode); }
    if (all && ui) for (const m of M) { v.set(m.x, m.y * S.v.relief, m.z); const dist = v.distanceTo(cam.position); v.project(cam); ui.place(m.id, (v.x * .5 + .5) * W, (-v.y * .5 + .5) * HH, v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.02, clamp(1.25 - dist / 150, .55, 1)); }
    const c = S.explore ? null : CHAPTERS.find(c => c.card && S.p > c.from && S.p < c.to), id = c ? c.id : null; if (id !== S.focus) { S.focus = id; ui?.setFocus(id); land.water.focus(id); } }   /* 選到的那一條河自己亮起來；圖示的波紋在 ripple.js */

  /* 標題、進度、進場與出場的水面 */
  function words() { if (S.warm) return; if (ui) { const deep = under && !S.explore && !under.dry; ui.setProgress(S.p, deep ? under.S.t : 1); const c = S.explore || after === -1 || time < S.hush ? null : deep && under.S.t < .82 ? under.y < (under.S.to ? -12.4 : -4.5) ? chapter("deep") : null : CHAPTERS.find(c => S.p >= c.from && S.p <= c.to), id = c ? c.id : null; if (id !== S.chapter) { S.chapter = id; ui.setChapter(id); } }
    if (edge) { if (S.p < .06 || S.p > .955) edge.center(W * .5, HH * .5); hand.step(S.explore ? 0 : ss(.962, .998, S.p), edge, S.explore ? 0 : S.p); } }

  /* 檢查用：停在路上某一點、從任意位置看 */
  const settle = (p, t, tt) => { S.p = S.target = p; tour.t = tt; fly = auto = null; dive = false; time = t; for (let i = 0; i < 40; i++) names(.05); for (let i = 0; i < 3; i++) step(performance.now(), true); };
  Object.assign(window.__CM__, { under, tour, renderer, land, post, cam, edge, goTo, explore, look, dial, step, resize, tier, gpu, now, orb, road: () => road, shot: (p, t = 6, tt = 1) => settle(p, t, p < .465 ? 0 : tt),
    free(c, t = 6) { const [x, y, z] = c.cam, X = c.at[0] - x, Y = c.at[1] - y, Z = c.at[2] - z, far = Math.hypot(X, Y, Z), [px, pz, pr] = c.pool || [c.at[0], c.at[2], 24]; free = pose({ x, y, z, yaw: Math.atan2(X, -Z), pitch: Math.asin(Y / far), far, fov: c.fov || 38, day: c.day ?? 1, blur: c.blur ?? 1, side: c.side || 0, px, pz, pr }); time = t; step(performance.now(), true); step(performance.now(), true); free = null; } });
  if (Q.has("p")) { S.p = S.target = clamp(+Q.get("p") || 0); under?.set(+Q.get("p") < 0 ? 0 : 1); }
  /* 每一種畫面先在看不到的地方各畫一次（河面、爬升、俯視），捲到的時候才不會頓。水下正在動，所以一格只畫一張 */
  /* 著色器交給顯示卡在背景編譯，編好才畫第一張（最多等 6 秒），水下的畫面不會停住 */
  { const jobs = [land.scene, ...PASSES].map(s => renderer.compileAsync(s, cam).catch(() => { })); await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 6000))]); }
  /* 貼圖一格只送一小條到顯示卡；水滴的路也先分幾次算好 */
  { const pics = new Set(); land.scene.traverse(o => { for (const m of [o.material].flat()) for (const u of Object.values(m?.uniforms || {})) if (u.value?.isTexture && !u.value.isRenderTargetTexture && u.value.image) pics.add(u.value); }); if (under) { const w = under.film.u.tWave.value ||= under.wave(); if (w) pics.add(w); }   /* 水線那張波紋圖也先送好，破水那一下才不會頓 */
    for (const x of pics) await feed(renderer, x, calm); await drop?.prepare?.(road, W / HH, calm); }
  /* 這台電腦畫一格要多久：直接問顯示卡，不看名字。來得及才開精細版；還是太慢就先把點數降好，開始捲之後就不用再換（?gpu=8 可以假裝每格 8 毫秒） */
  const gl = renderer.getContext(), clock = gl.getExtension("EXT_disjoint_timer_query_webgl2"), plain = () => { S.fine = false; land.landU.uFine.value = 0; };
  async function cost(p) { if (Q.has("gpu")) return +Q.get("gpu") * (S.fine ? 1.2 : 1) * lighter * lighter; if (!clock) return 0; let best = 0; S.p = S.target = p; for (let k = 0; k < 6; k++) { if (best && (best < 3.5 || k > 2 && best > 14)) break; const q = gl.createQuery(); gl.beginQuery(clock.TIME_ELAPSED_EXT, q); step(performance.now(), true); gl.endQuery(clock.TIME_ELAPSED_EXT); gl.flush(); for (let i = 0; i < 12; i++) { await frame(); if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { const ms = gl.getParameter(clock.GPU_DISJOINT_EXT) ? 0 : gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; if (ms && (!best || ms < best)) best = ms; break; } } gl.deleteQuery(q); } return best; }
  ui?.setLook(S.v, S.look); S.fine = fine; S.warm = true; { const p0 = S.p, t0 = under?.S.t; for (const p of [0, .2, .42, .55, .9, p0]) { S.p = S.target = p; const y = under?.S.on; if (under) { under.S.on = p === 0 && t0 < 1; } const c0 = performance.now(); step(c0, true); (S.warmMs ??= []).push([p, +(performance.now() - c0).toFixed(1)]); if (under) under.S.on = y; if (S.wading) await new Promise(r => requestAnimationFrame(r)); }
    if (!Q.has("hold") || Q.has("gpu")) { const T = beat || 16.7, on = under?.S.on; if (under) under.S.on = false; let g = Math.max(await cost(.2), await cost(.9)); S.gpuMs = [+g.toFixed(2)]; if (S.fine && g > Math.max(8, T * .62)) { plain(); g = Math.max(await cost(.2), await cost(.9)); S.gpuMs.push(+g.toFixed(2)); }
      if (g > 12) { lighter = Math.max(.6, Math.sqrt(11 / g)); resize(); } else if (tier === "mid" && g > 0 && g < 6.5) { roomy = true; resize(); } S.p = S.target = p0; step(performance.now(), true); if (under) under.S.on = on; } } S.warm = false;
  S.wading = false; S.chapter = null; tour.t = 0; S.ready = true; ui?.setLoad(1); ui?.setReady(); ui?.setWait?.(1); document.documentElement.dataset.cm = "ready"; EARLY.forEach(k => removeEventListener(k, early)); if (S.want && performance.now() - S.wantAt < 6000) push(S.want); S.want = 0;
  /* governor：捲的時候常常來不及（三成五以上的格子超過 22 毫秒），先關精細版（沒有感覺），再把點數往下降；降的那一下會頓，所以等手停下來才換。只降不升，不會忽大忽小 */
  const slow = { n: 0, bad: 0, half: 0, cuts: 0, due: false }, clear = () => { slow.n = slow.bad = slow.half = 0; };
  function pace(d, idle) { if (slow.due && idle) { slow.due = false; lighter *= .84; resize(); clear(); return; } if (under && !under.dry && !S.explore || d > 200) return clear(); if (idle || d < 1) return; slow.n++; if (d > 22.5) slow.bad++; if (d > beat * 1.6) slow.half++; if (slow.n < 90) return; const r = slow.bad / slow.n, h = slow.half / slow.n; clear();
    if (S.fine && (r > .35 || beat < 11.5 && h > .5)) return plain(); if (r > .35 && slow.cuts < 3 && !(S.gpuMs && Math.max(...S.gpuMs) < 5)) { slow.cuts++; slow.due = true; } if (slow.due && r > .75) { slow.due = false; lighter *= .84; resize(); } }
  /* 停著看的時候省電：鏡頭停了、沒有人在捲或拖，更新率高的螢幕就兩格畫一次（每秒還有 60 格上下）；一捲馬上回到全速（?rest=0 關掉） */
  const still = () => S.p === S.target && !fly && !auto && !dive && after == null && !under?.moving && (tour.t <= 0 || tour.t >= 1) && !(S.explore && (pts.size || Math.abs(orb.to.az - orb.az) + Math.abs(orb.to.pol - orb.pol) > .0015 || Math.abs(orb.to.d - orb.d) + Math.abs(orb.to.x - orb.x) + Math.abs(orb.to.z - orb.z) > .06)), rest = { ms: 0, odd: false, on: Q.get("rest") !== "0" };
  if (!Q.has("hold")) { let lost = false; let seen = 0; const loop = t => { if (!document.hidden && !lost) { const d = t - seen; seen = t; tick(d); rest.ms = rest.on && still() ? rest.ms + Math.min(d, 50) : 0; const idle = rest.ms > 700; if (!(idle && beat < 11.5 && (rest.odd = !rest.odd))) step(t); pace(d, idle); } if (hand.on) hand.asleep = true; else requestAnimationFrame(loop); };
  hand.meet({ S, ui, edge, get under() { return under; }, goTo, push, chapter, renderer, wake() { if (!hand.asleep) return; hand.asleep = false; seen = last = performance.now(); if (hand.stale) { hand.stale = false; resize(); } requestAnimationFrame(loop); } }); canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; }); canvas.addEventListener("webglcontextrestored", () => location.reload()); requestAnimationFrame(t => { last = t; loop(t); }); }
}

/* 打不開的時候說清楚：不支援 3D 的瀏覽器，或是地景的檔案沒載完 */
start().catch(e => { console.error(e); S.wading = false; const none = !document.createElement("canvas").getContext("webgl2"), p = document.querySelector(".cm-miss p"); const text = none ? "這個瀏覽器打不開立體畫面，請換 Chrome、Edge 或 Safari 再試" : "立體地景沒有載完，請重新整理一次"; if (p) p.textContent = text; $("loader")?.classList.remove("is-open", "is-done"); S.miss?.(text); document.documentElement.dataset.cm = "none"; });
