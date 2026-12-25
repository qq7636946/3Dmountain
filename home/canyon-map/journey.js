/* 峽谷新樣式：捲動、鏡頭、光、後製（2026-12-24）
   滾輪只推「路程 0–1」；鏡頭、光池、名字、圓點、標題都由路程決定，往回滾就原路退回。
   網址參數：?look=gold|brand|blend（外觀）、?q=high|mid|low（畫質）、?p=0.55（直接到某個位置）、?panel=1（打開調整面板） */
import * as THREE from "three";
import { createLand, fullscreen } from "./land.js";
import { CHAPTERS, PLACES, DIALS, LOOKS } from "./data.js";

const Q = new URLSearchParams(location.search), $ = id => document.getElementById(id), V3 = THREE.Vector3;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const less = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- 路線 ----------
   p 路程、cam 鏡頭、at 看哪裡、fov 視角、day 清晨 0 → 白天 1、pool 光池中心 x,z,半徑、blur 四周模糊、hop 這一段飛起來多高、side 畫面往右讓多少（左邊放卡片） */
export const KEYS = [
  { p: 0, cam: [-18.5, 1.55, 127], at: [-13, 3.1, 100], fov: 50, day: 0, pool: [-8, 70, 60], blur: .35 },
  { p: .055, via: 1, cam: [-13, 2.3, 109], at: [-10.5, 3.6, 80], fov: 48, day: .05, pool: [-14, 66, 44], blur: .5 },
  { p: .1, via: 1, cam: [-25, 12.5, 106], at: [-22, 3.4, 73], fov: 43, day: .5, pool: [-30, 62, 30], blur: .8 },
  { p: .15, cam: [-54, 24, 100], at: [-34, 2, 52], fov: 38, day: 1, pool: [-37, 58, 25], blur: 1 },
  { p: .29, cam: [-4, 17, 78], at: [8, 2, 36], fov: 38, day: 1, pool: [21, 46, 24], blur: 1 },
  { p: .41, cam: [-20, 15, 34], at: [4, 0, -20], fov: 38, day: 1, pool: [2, -18, 27], blur: .95 },
  { p: .55, cam: [1, 104, 79], at: [1, 0, -11], fov: 37, day: 1, pool: [2, -14, 46], blur: .8 },
  { p: .66, cam: [-52, 27, 37], at: [-64, 1, 0], fov: 34, day: 1, pool: [-66, -6, 23], blur: 1, side: .13, hop: 6 },
  { p: .74, cam: [60, 27, 0], at: [62, 1, -40], fov: 34, day: 1, pool: [64, -48, 23], blur: 1, side: .13, hop: 24 },
  { p: .82, cam: [58, 28, 84], at: [68, 1, 44], fov: 34, day: 1, pool: [72, 34, 23], blur: 1, side: .13, hop: 14 },
  { p: .9, cam: [10, 27, 87], at: [-3, 1, 42], fov: 34, day: 1, pool: [-16, 44, 25], blur: 1, side: .13, hop: 14 },
  { p: .955, cam: [1, 9, 6], at: [0, 1.5, -40], fov: 42, day: .92, pool: [0, -40, 40], blur: .8, hop: 0 },
  { p: 1, cam: [0, 5.2, -58], at: [0, 4.4, -120], fov: 46, day: .8, pool: [0, -90, 60], blur: .5 }
];
const pose = () => ({ cam: new V3, at: new V3, fov: 40, day: 1, pool: new V3, blur: 1, side: 0 });
const K = KEYS.map(k => ({ ...k, cam: new V3(...k.cam), at: new V3(...k.at), pool: new V3(...k.pool), side: k.side || 0, hop: k.hop || 0 }));
/* 每一站慢下來、站與站之間加速；站上仍有一點點速度，不會整個停住。via：只是路過，不慢下來 */
const STOPS = K.filter(k => !k.via).map(k => k.p), easeSeg = t => mix(t, t * t * t * (t * (t * 6 - 15) + 10), .8);
const slope = (z, b, c, f) => { const d = 1 / (c.p - z.p); return f.map(n => new V3().subVectors(c[n], z[n]).multiplyScalar(d)); };
K.forEach((k, i) => { [k.mCam, k.mAt] = slope(K[Math.max(0, i - 1)], k, K[Math.min(K.length - 1, i + 1)], ["cam", "at"]); });
function herm(a, ma, b, mb, t, L, o) { const t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = (t3 - 2 * t2 + t) * L, h2 = 3 * t2 - 2 * t3, h3 = (t3 - t2) * L; return o.set(a.x * h0 + ma.x * h1 + b.x * h2 + mb.x * h3, a.y * h0 + ma.y * h1 + b.y * h2 + mb.y * h3, a.z * h0 + ma.z * h1 + b.z * h2 + mb.z * h3); }
export function poseAt(p, o = pose()) {
  p = clamp(p); let s = 0; while (s < STOPS.length - 2 && p > STOPS[s + 1]) s++; const q = mix(STOPS[s], STOPS[s + 1], easeSeg(clamp((p - STOPS[s]) / (STOPS[s + 1] - STOPS[s]))));
  let i = 0; while (i < K.length - 2 && q > K[i + 1].p) i++; const a = K[i], b = K[i + 1], L = b.p - a.p, t = clamp((q - a.p) / L), line = b.hop || a.hop;
  if (line) { o.cam.lerpVectors(a.cam, b.cam, t); o.at.lerpVectors(a.at, b.at, t); o.cam.y += b.hop * Math.sin(Math.PI * t); } else { herm(a.cam, a.mCam, b.cam, b.mCam, t, L, o.cam); herm(a.at, a.mAt, b.at, b.mAt, t, L, o.at); }
  o.pool.lerpVectors(a.pool, b.pool, t); o.fov = mix(a.fov, b.fov, t); o.day = mix(a.day, b.day, t); o.blur = mix(a.blur, b.blur, t); o.side = mix(a.side, b.side, t); return o;
}
const blend = (a, b, t, o) => { o.cam.lerpVectors(a.cam, b.cam, t); o.at.lerpVectors(a.at, b.at, t); o.pool.lerpVectors(a.pool, b.pool, t); for (const k of ["fov", "day", "blur", "side"]) o[k] = mix(a[k], b[k], t); return o; };
const copyPose = (a, o) => { o.cam.copy(a.cam); o.at.copy(a.at); o.pool.copy(a.pool); for (const k of ["fov", "day", "blur", "side"]) o[k] = a[k]; return o; };

/* ---------- 後製：四周模糊、色調 ---------- */
const DOWN = `precision highp float; in vec2 v; out vec4 C; uniform sampler2D s; uniform vec2 px; vec4 g(vec2 o){ vec4 c=texture(s,v+o*px); c=vec4(clamp(c.rgb,0.,40.),clamp(c.a,0.,600.)); return c.r+c.g+c.b+c.a>=0.?c:vec4(0.); } void main(){ vec4 c=g(vec2(0))*.125; c+=(g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.125; c+=(g(vec2(-2,0))+g(vec2(2,0))+g(vec2(0,-2))+g(vec2(0,2)))*.0625; c+=(g(vec2(-2,-2))+g(vec2(2,-2))+g(vec2(-2,2))+g(vec2(2,2)))*.03125; C=c; }`;
const SOFT = `precision highp float; in vec2 v; out vec4 C; uniform sampler2D s; uniform vec2 px; void main(){ vec4 c=texture(s,v)*.2; vec2 a=px*1.35; c+=(texture(s,v+vec2(a.x,0.))+texture(s,v-vec2(a.x,0.))+texture(s,v+vec2(0.,a.y))+texture(s,v-vec2(0.,a.y)))*.12; a*=1.55; vec2 b=a*.7071; c+=(texture(s,v+b)+texture(s,v-b)+texture(s,v+vec2(b.x,-b.y))+texture(s,v+vec2(-b.x,b.y)))*.08; C=c; }`;
const FINAL = `precision highp float; in vec2 v; out vec4 C; uniform sampler2D s0,s1,s2,s3; uniform vec2 p1,p2,p3,uRes; uniform float uTilt,uFocus,uBand,uExp,uVig,uBlue,uWarm,uT;
vec3 four(sampler2D s,vec2 p){ vec2 o=p*.5; return (texture(s,v+o).rgb+texture(s,v-o).rgb+texture(s,v+vec2(o.x,-o.y)).rgb+texture(s,v+vec2(-o.x,o.y)).rgb)*.25; }
float coc(float d){ float a=1./max(d,.4),f=1./uFocus; float z=abs(a-f)*uFocus; vec2 q=(v-vec2(.5,.52)); float e=smoothstep(.30,.86,length(q*vec2(1.12,1.0))); return clamp((smoothstep(uBand,uBand+.75,z)+e*.62)*uTilt,0.,1.); }
vec3 tone(vec3 x){ x*=uExp; return clamp((x*(2.43*x+.03))/(x*(2.32*x+.62)+.14),0.,1.); }
void main(){ vec4 a=texture(s0,v); float d=mix(a.a,texture(s1,v).a,.5), k=coc(d)*3.; vec3 c=a.rgb; c=c.r+c.g+c.b>=0.?min(c,vec3(60.)):vec3(0.);
  if(k>.02){ vec3 b1=four(s1,p1); c=mix(c,b1,min(1.,k)); if(k>1.){ c=mix(c,four(s2,p2),min(1.,k-1.)); if(k>2.) c=mix(c,four(s3,p3),k-2.); } }
  c+=max(four(s3,p3)-.92,0.)*.10; /* 只有很亮的地方有一點暈 */
  float r=length((v-.5)*vec2(1.05,.98)); c*=1.-uVig*smoothstep(.34,.92,r); c=tone(c); float l=dot(c,vec3(.3,.59,.11));
  c=mix(c,c*vec3(.93,.99,1.07)+vec3(0.,.004,.012)*(1.-l),uBlue); c=mix(c,c*vec3(1.05,1.0,.90),uWarm*.5*l); c=pow(c,vec3(1./2.2)); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; C=vec4(c+n/255.,1.); }`;

function createPost(renderer, samples) {
  const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, main = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: true, samples }), L = [0, 1, 2].map(() => [new THREE.WebGLRenderTarget(4, 4, o), new THREE.WebGLRenderTarget(4, 4, o)]);
  const px = () => ({ value: new THREE.Vector2 }), down = fullscreen(DOWN, { s: { value: null }, px: px() }), soft = fullscreen(SOFT, { s: { value: null }, px: px() });
  const fin = fullscreen(FINAL, { s0: { value: main.texture }, s1: { value: L[0][1].texture }, s2: { value: L[1][1].texture }, s3: { value: L[2][1].texture }, p1: px(), p2: px(), p3: px(), uRes: px(), uTilt: { value: 1 }, uFocus: { value: 40 }, uBand: { value: .2 }, uExp: { value: 1 }, uVig: { value: .5 }, uBlue: { value: .4 }, uWarm: { value: .4 }, uT: { value: 0 } });
  return { main, fin, size(w, h) { main.setSize(w, h); L.forEach((l, i) => l.forEach(t => t.setSize(Math.max(1, w >> i + 1), Math.max(1, h >> i + 1)))); ["p1", "p2", "p3"].forEach((k, i) => fin.u[k].value.set(1 / L[i][0].width, 1 / L[i][0].height)); fin.u.uRes.value.set(w, h); },
    draw(scene, cam) { renderer.setRenderTarget(main); renderer.render(scene, cam); let src = main; for (const [a, b] of L) { down.u.s.value = src.texture; down.u.px.value.set(1 / src.width, 1 / src.height); down.draw(renderer, a); soft.u.s.value = a.texture; soft.u.px.value.set(1 / a.width, 1 / a.height); soft.draw(renderer, b); src = b; } fin.draw(renderer, null); } };
}

/* ---------- 開始 ---------- */
const canvas = $("land"), opts = { canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" };
const S = { p: 0, target: 0, look: "blend", v: { ...LOOKS.blend }, explore: false, chapter: null, places: "off", focus: null, ready: false, frames: 0 };
window.__CM__ = { S, KEYS, poseAt, THREE };

async function start() {
  const renderer = new THREE.WebGLRenderer(opts); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = true; renderer.setClearColor(0x0d1b29, 1); renderer.info.autoReset = true;
  const dbg = renderer.getContext().getExtension("WEBGL_debug_renderer_info"), gpu = dbg ? renderer.getContext().getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "", small = Math.min(innerWidth, innerHeight) < 760 && matchMedia("(pointer: coarse)").matches;
  const tier = Q.get("q") || (small ? "low" : /Intel|UHD|Iris|Microsoft Basic|SwiftShader|Mali|Adreno [1-6]/i.test(gpu) ? "mid" : "high");
  let ui = null, edge = null; const on = {
    jump: id => { const c = CHAPTERS.find(c => c.id === id); if (c) goTo(c.at); }, pick: id => { if (!id) { if (S.focus) goTo(CHAPTERS.find(c => c.id === "perspective").at); return; } const c = CHAPTERS.find(c => c.id === id); goTo(c ? c.at : CHAPTERS.find(c => c.id === "perspective").at); }, hover: id => { S.hover = id; },
    explore: v => explore(v), dial: (k, v) => dial(k, v), look: n => look(n), sound: () => { }, replay: () => goTo(0, 2200) };
  try { ui = (await import("./ui.js")).createUI(on); } catch (e) { console.warn("介面還沒載入：", e.message); }
  const land = await createLand({ renderer, tier, onLoad: f => ui?.setLoad(f * .94) }), post = createPost(renderer, tier === "high" ? 4 : tier === "mid" ? 2 : 0), cam = new THREE.PerspectiveCamera(40, 1, .12, 1400);
  try { await document.fonts.load('400 40px "DM Sans"'); await document.fonts.load('500 40px "Noto Sans TC"', "知識科技企業人才資本"); } catch { }
  for (const n of NAMES) land.addName(n);

  /* 外觀與調整 */
  let sunTimer = 0;
  function dial(k, v) { S.v[k] = v; apply(k); }
  function look(n) { if (!LOOKS[n]) return; S.look = n; S.v = { ...LOOKS[n] }; apply(); ui?.setLook(S.v, n); }
  function apply(k) { const v = S.v, U = land.U; U.uSun.value = v.sun; U.uPool.value = v.pool; U.uRelief.value = v.relief; U.uRock.value = v.rock; U.uGreen.value = v.green; U.uSat.value = v.sat; U.uDetail.value = v.detail; U.uRiver.value = v.river; Object.assign(land.state, { warm: v.warm, blue: v.blue, mist: v.mist }); post.fin.u.uBlue.value = v.blue * .8; post.fin.u.uWarm.value = v.warm * .7;
    if (land.sun.az !== v.sunAz || land.sun.el !== v.sunEl) { land.sun.az = v.sunAz; land.sun.el = v.sunEl; if (S.ready) { clearTimeout(sunTimer); sunTimer = setTimeout(() => land.bakeSun(), 90); } else S.sunDirty = true; } }
  if (LOOKS[Q.get("look")]) S.look = Q.get("look"); S.v = { ...LOOKS[S.look] }; apply(); if (S.sunDirty) await land.bakeSun();

  /* 尺寸：最多 1.25 倍、約 330 萬點 */
  let W = 0, HH = 0; function resize() { W = innerWidth; HH = innerHeight; const max = tier === "high" ? 3.3e6 : tier === "mid" ? 1.9e6 : 1.2e6, r = Math.min(devicePixelRatio || 1, tier === "low" ? 1.5 : 1.25, Math.sqrt(max / (W * HH))); renderer.setPixelRatio(r); renderer.setSize(W, HH, false); post.size(Math.round(W * r), Math.round(HH * r)); cam.aspect = W / HH; edge?.resize(); }
  resize(); addEventListener("resize", resize);

  /* 飛過去：從現在的樣子直接飛到那一站，不會一站一站經過 */
  let fly = null; const from = pose(), now = pose(), want = pose();
  function goTo(p, ms = 1500) { auto = null; if (S.explore) explore(false, true); copyPose(now, from); const d = Math.abs(p - S.p); fly = { t: 0, ms: less ? 1 : ms * mix(.75, 1.15, clamp(d * 2)), hop: clamp(from.cam.distanceTo(poseAt(p, want).cam) * .16, 0, 18) }; fly.far = d > .03; if (fly.far) land.drop.jump(p); S.p = S.target = p; }

  /* 自由探索：拖曳旋轉、滾輪縮放、右鍵移動 */
  const orb = { az: 0, pol: 45, d: 90, at: new V3, tAz: 0, tPol: 45, tD: 90, tAt: new V3 };
  function explore(v, silent) { if (v === S.explore) return; auto = null; S.explore = v; copyPose(now, from); if (v) { const e = now.cam.clone().sub(now.at), d = e.length(); orb.tAz = orb.az = Math.atan2(e.x, e.z); orb.tPol = orb.pol = Math.asin(clamp(e.y / d, -1, 1)); orb.tD = orb.d = clamp(d, 16, 118); orb.tAt.copy(now.at).setY(0); orb.at.copy(orb.tAt); if (!silent) fly = null; } else if (!silent) fly = { t: 0, ms: 1100, hop: 0 }; ui?.setExplore(v); }
  function orbit(dt, o) { const k = 1 - Math.exp(-dt * 7); orb.tPol = clamp(orb.tPol, .30, 1.35); orb.tD = clamp(orb.tD, 14, 122); orb.tAt.x = clamp(orb.tAt.x, -84, 84); orb.tAt.z = clamp(orb.tAt.z, -84, 88); orb.az += (orb.tAz - orb.az) * k; orb.pol += (orb.tPol - orb.pol) * k; orb.d += (orb.tD - orb.d) * k; orb.at.lerp(orb.tAt, k); const y = Math.sin(orb.pol) * orb.d, r = Math.cos(orb.pol) * orb.d; o.at.copy(orb.at); o.cam.set(orb.at.x + Math.sin(orb.az) * r, y, orb.at.z + Math.cos(orb.az) * r); o.cam.y = Math.max(o.cam.y, Math.max(0, land.heightAt(clamp(o.cam.x, -127, 127), clamp(o.cam.z, -127, 127))) * S.v.relief + 2.2); o.fov = 36; o.day = 1; o.pool.set(orb.at.x, orb.at.z, S.v.poolSize + orb.d * .12); o.blur = 1; o.side = 0; return o; }

  /* 輸入 */
  const STEP = .0138; addEventListener("wheel", e => { if (e.target.closest?.("[data-scroll]")) return; if (e.ctrlKey) return; e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1); if (S.explore) { orb.tD *= Math.exp(clamp(d, -260, 260) * .0011); return; } push(clamp(d, -360, 360) / 120 * STEP); }, { passive: false });
  let auto = null; function push(d) { if (!S.ready) return; auto = null; if (fly && fly.t > .55) fly.t = Math.max(fly.t, .8); S.target = clamp(S.target + d); }
  addEventListener("keydown", e => { if (e.target.closest?.("input,textarea,[data-scroll]")) return; const k = { ArrowDown: .03, ArrowUp: -.03, PageDown: .08, PageUp: -.08, " ": e.shiftKey ? -.08 : .08 }[e.key]; if (k) { e.preventDefault(); push(k); } else if (e.key === "Home") goTo(0, 2200); else if (e.key === "End") goTo(1, 2200); else if (e.key === "Escape" && S.explore) explore(false); });
  const pts = new Map(); let pinch = 0;
  canvas.addEventListener("pointerdown", e => { pts.set(e.pointerId, [e.clientX, e.clientY, e.button]); canvas.setPointerCapture(e.pointerId); }); const up = e => { pts.delete(e.pointerId); pinch = 0; }; canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); canvas.addEventListener("contextmenu", e => S.explore && e.preventDefault());
  canvas.addEventListener("pointermove", e => { mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / HH * 2 - 1; const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && S.explore) orb.tD *= pinch / d; pinch = d; return; }
    if (S.explore) { if (p[2] === 2 || e.shiftKey) { const s = orb.d * .0011, c = Math.cos(orb.az), n = Math.sin(orb.az); orb.tAt.x += (-dx * c - dy * n) * s; orb.tAt.z += (dx * n - dy * c) * s; } else { orb.tAz -= dx * .0042; orb.tPol += dy * .0034; } } else if (e.pointerType === "touch") push(-dy / HH * .16); });
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };

  /* 每一格 */
  const FREE = {}, v = new V3, lead = pose(), dropAt = { x: 0, y: 0 }; let last = 0, time = 0, orderName = "";
  function step(t, force) {
    const dt = force ? 1 / 60 : Math.min(.05, (t - last) / 1000 || 0); last = t; time += dt; if (auto) { auto.t += dt; const k = clamp((auto.t - .9) / auto.sec); S.target = auto.to * (k * k * (3 - 2 * k)); if (k >= 1) auto = null; } S.p += (S.target - S.p) * (1 - Math.exp(-dt * S.v.glide)); if (Math.abs(S.target - S.p) < 2e-5) S.p = S.target;
    if (S.explore) { sunTour(dt, want); orbit(dt, want); } else { poseAt(Math.min(1, S.p + .010), lead); poseAt(S.p, want); want.pool.copy(lead.pool); sunTour(dt, want); want.pool.z *= S.v.poolSize / 34; const e = want.cam.distanceTo(want.at), a = Math.sin(time * .11) * .010 * ss(.05, .15, S.p) * (1 - ss(.93, .96, S.p)); if (!less) { v.subVectors(want.cam, want.at); const c = Math.cos(a), n = Math.sin(a); want.cam.set(want.at.x + v.x * c + v.z * n, want.cam.y + Math.sin(time * .17 + 1) * e * .0016, want.at.z - v.x * n + v.z * c); } }
    if (fly) { fly.t += dt * 1000 / fly.ms; const k = clamp(fly.t), e = 1 - Math.pow(1 - k, 3.4), q = k < .5 ? e : e; blend(from, want, q * ss(0, .16, k) + (1 - ss(0, .16, k)) * k * k * 6 * .5, now); now.cam.y += fly.hop * Math.sin(Math.PI * q); if (k >= 1) fly = null; } else copyPose(FREE.p || want, now);
    mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 3)); mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 3));
    cam.position.copy(now.cam); if (S.v.sway > 0) { const d = now.cam.distanceTo(now.at) * .045 * S.v.sway; v.subVectors(now.at, now.cam).normalize(); cam.position.x += -v.z * mouse.sx * d; cam.position.z += v.x * mouse.sx * d; cam.position.y -= mouse.sy * d * .5; }
    if (!S.explore) { const g = Math.max(0, land.heightAt(clamp(cam.position.x, -127, 127), clamp(cam.position.z, -127, 127))) * S.v.relief + .9; if (cam.position.y < g) cam.position.y = g; }
    cam.fov = clamp(now.fov * S.v.fov / 36 * (cam.aspect < 1.2 ? mix(1.55, 1, clamp((cam.aspect - .45) / .75)) : 1), 14, 84); cam.lookAt(now.at); if (now.side > .001 && W > HH * 1.1) cam.setViewOffset(W, HH, -now.side * W * .5, 0, W, HH); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    /* 光 */
    land.state.day = now.day; land.state.first = S.explore ? 0 : 1 - ss(.018, .085, S.p); land.mood(); land.U.uPoolC.value.copy(now.pool); const d = now.cam.distanceTo(now.at); land.U.uFogNear.value = d * .8; land.U.uFogK.value = mix(.0125, .0050, ss(6, 70, now.cam.y));
    const f = post.fin.u; f.uTilt.value = S.v.tilt * now.blur; f.uFocus.value = d; f.uBand.value = mix(.55, .10, ss(4, 60, now.cam.y)); f.uVig.value = mix(.42, .60, ss(4, 40, now.cam.y)); f.uExp.value = mix(1.06, 1.0, now.day);
    names(dt); markers(); land.drop.update(cam, S.p, time, dt, fly && fly.far ? clamp(fly.t) : null); land.drop.screen(cam, W, HH, dropAt); land.update(cam, time); land.props.update(cam, S.v, HH); post.draw(land.scene, cam); S.frames++; words();
  }

  /* 到俯視圖時：陽光順時針繞湖一圈，照到哪座山，名字就浮出來，標題那句話裡同一個詞跟著變冰藍；最後光停在湖上 */
  const SUNS = NAMES.filter(n => n.map).map(n => n.sun), LAKE = [2, -14, 46], tour = { t: 0, u: 0, sec: 4.4 }, word = $w();
  function $w() { const el = document.querySelector('.cm-title[data-id="perspective"] p'); if (!el || el.querySelector("i")) return null; const list = [...NAMES.filter(n => n.map).map(n => n.word), "恒灝"]; el.innerHTML = el.textContent.replace(new RegExp(list.join("|"), "g"), m => `<i data-w="${m}" style="font-style:normal;transition:color .55s ease">${m}</i>`); return list.map(m => el.querySelector(`[data-w="${m}"]`)); }
  function sunTour(dt, o) {
    if (S.p < .465 && !S.explore) tour.t = 0; else if (S.p > .612 || S.explore) tour.t = 1; else if (!fly && S.p > .505 && tour.t < 1) tour.t = Math.min(1, tour.t + dt / tour.sec);
    const n = SUNS.length, u = tour.u = tour.t * (n + 1.15), on = ss(.49, .515, S.p) * (1 - ss(.585, .612, S.p)); if (on > 0 && !S.explore) { const i = Math.min(n, Math.floor(u)), f = i >= n ? 1 : ss(.42, 1, u - i), a = SUNS[Math.min(i, n - 1)], b = i >= n - 1 ? LAKE : SUNS[i + 1], q = i >= n ? LAKE : a.map((v, k) => mix(v, b[k], f)); o.pool.x = mix(o.pool.x, q[0], on); o.pool.y = mix(o.pool.y, q[1], on); o.pool.z = mix(o.pool.z, q[2], on); }
    if (word) word.forEach((el, i) => { const lit = S.explore ? i === n : i < n ? u > i + .12 && u < i + 1.02 : u > n + .1; if (el && el.lit !== lit) { el.lit = lit; el.style.color = lit ? "#9fdcec" : ""; } }); }

  /* 名字：遠景的五座山、近景的河 */
  const A = Object.fromEntries(NAMES.map(n => [n.id, 0]));
  function names(dt) { const map = S.explore ? ss(40, 62, now.cam.y) : ss(.485, .545, S.p) * (1 - ss(.605, .632, S.p)), near = S.explore ? 1 - ss(38, 56, now.cam.y) : 0;
    let mi = 0; for (const n of NAMES) { let a, k = 1; if (n.map) { const u = tour.u - mi++; k = S.explore ? 1 : clamp(u * 1.6); a = map * ss(0, .5, k) * mix(1, .72, ss(1, 1.6, u)); } else { a = n.show ? ss(n.show[0], n.show[0] + .022, S.p) * (1 - ss(n.show[1] - .02, n.show[1], S.p)) : 0; if (S.explore) a = near; } A[n.id] += (a - A[n.id]) * (1 - Math.exp(-dt * 9)); land.setName(n.id, A[n.id] * .92, k); } }

  /* 圓點：只有搬動，不讀版面 */
  const M = PLACES.filter(p => p.kind !== "range").map(p => ({ ...p, y: Math.max(0, land.heightAt(p.x, p.z)) + (p.kind === "hub" ? .2 : 1.1) }));
  function markers() { const all = S.explore || (S.p > .515 && S.p < .925 && (tour.u > SUNS.length + .05 || S.p > .612)), mode = all && !fly ? "all" : all ? "all" : "off"; if (mode !== S.places) { S.places = mode; ui?.setPlaces(mode); }
    if (all && ui) for (const m of M) { v.set(m.x, m.y * S.v.relief, m.z); const dist = v.distanceTo(cam.position); v.project(cam); const inside = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.02; ui.place(m.id, (v.x * .5 + .5) * W, (-v.y * .5 + .5) * HH, inside, clamp(1.25 - dist / 150, .55, 1)); }
    const c = CHAPTERS.find(c => c.card && S.p > c.from && S.p < c.to), id = S.explore ? null : c ? c.id : null; if (id !== S.focus) { S.focus = id; ui?.setFocus(id); }
    const f = id && M.find(m => m.id === id), want = f ? 1 : 0; ring.a += (want - ring.a) * .09; if (f) { if (ring.id !== id) { ring.id = id; ring.turn = 0; } ring.x = f.x; ring.z = f.z; } ring.turn += (1.05 - ring.turn) * .055; land.setRing(ring.x, ring.z, 5.8, want ? ring.turn : 1.05, ring.a); const ids = { ai: 0, derivatives: 64, private: 128, public: 192 }; land.waterU.uFocusId.value = id ? ids[id] : -100; land.waterU.uFlow.value.y += ((id ? .25 : 1) - land.waterU.uFlow.value.y) * .06; land.waterU.uFlow.value.x = mix(.25, 1, ss(.3, .5, S.explore ? 1 : S.p)); }
  const ring = { x: 0, z: 0, a: 0, turn: 0, id: "" };

  /* 標題、進度、進場與出場的水面 */
  function words() { if (!ui) return; ui.setProgress(S.p); const c = S.explore ? null : CHAPTERS.find(c => S.p >= c.from && S.p <= c.to), id = c ? c.id : null; if (id !== S.chapter) { S.chapter = id; ui.setChapter(id); }
    if (edge) { if (S.p < .06 || S.p > .955) edge.center(clamp(dropAt.x, W * .2, W * .8), clamp(dropAt.y, HH * .3, HH * .7)); edge.enter(S.explore ? 1 : ss(0, .055, S.p)); edge.leave(S.explore ? 0 : ss(.962, .998, S.p)); } }

  Object.assign(window.__CM__, { tour, renderer, land, post, cam, goTo, explore, look, dial, step, resize, tier, gpu, now, orb, shot(p, t = 6, tt = 1) { S.target = S.p = p; tour.t = p < .465 ? 0 : tt; fly = null; time = t; for (let i = 0; i < 40; i++) { last = 0; names(.05); ring.a = ring.a; } if (S.focus) { ring.turn = 1.05; ring.a = 1; } step(performance.now(), true); if (S.focus) { ring.turn = 1.05; ring.a = 1; } step(performance.now(), true); step(performance.now(), true); } });
  try { edge = (await import("./water-edge.js")).createWaterEdge({ host: document.body, entryPicture: "canyon-map/land/entry-water.webp", exitPicture: "images/news/sea.webp" }); await Promise.race([edge.ready, new Promise(r => setTimeout(r, 4000))]); window.__CM__.edge = edge; } catch (e) { console.warn("水面轉場還沒載入：", e.message); }
  window.__CM__.free = (c, t = 6) => { time = t; copyPose({ cam: new V3(...c.cam), at: new V3(...c.at), pool: new V3(...(c.pool || [c.at[0], c.at[2], 24])), fov: c.fov || 38, day: c.day ?? 1, blur: c.blur ?? 1, side: c.side || 0 }, FREE.p = FREE.p || pose()); step(performance.now(), true); step(performance.now(), true); FREE.p = null; };
  if (Q.has("p")) S.p = S.target = clamp(+Q.get("p")); ui?.setLook(S.v, S.look); step(performance.now(), true); step(performance.now(), true); S.ready = true; ui?.setLoad(1); ui?.setReady(); document.documentElement.dataset.cm = "ready";
  if (!Q.has("hold") && !Q.has("p") && Q.get("auto") !== "0" && !less) auto = { t: 0, to: .15, sec: 8.5 };
  if (!Q.has("hold")) { const loop = t => { if (!document.hidden && !lost) step(t); requestAnimationFrame(loop); }; let lost = false; canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; }); canvas.addEventListener("webglcontextrestored", () => location.reload()); requestAnimationFrame(t => { last = t; loop(t); }); }
}

/* 躺在地上的字。map：俯視時五座山的名字；其餘：經過時才出現的小字 */
const row = (x, z, deg, len, bend = 0) => { const a = deg * Math.PI / 180, c = Math.cos(a) * len / 2, n = Math.sin(a) * len / 2; return [[x - c, z - n], [x - Math.sin(a) * bend, z + Math.cos(a) * bend], [x + c, z + n]]; };
export const NAMES = [
  { id: "m-knowledge", map: 1, sun: [-40, 40, 27], word: "知識", en: "KNOWLEDGE", zh: "知識", size: 3.1, line: row(-48, 26, 0, 27, .8) },
  { id: "m-technology", map: 1, sun: [-54, -30, 27], word: "科技", en: "TECHNOLOGY", zh: "科技", size: 3.1, line: row(-51, -16.5, 0, 29, .6) },
  { id: "m-enterprise", map: 1, sun: [48, -54, 27], word: "企業", en: "ENTERPRISE", zh: "企業", size: 3.1, line: row(44, -41, 0, 29, .6) },
  { id: "m-talent", map: 1, sun: [72, 2, 26], word: "人才", en: "TALENT", zh: "人才", size: 3.1, line: row(66, -18.5, 0, 18, .4) },
  { id: "m-capital", map: 1, sun: [32, 44, 26], word: "資本", en: "CAPITAL", zh: "資本", size: 3.1, line: row(47, 23, -7, 20, .5) },
  { id: "n-knowledge", show: [.115, .235], en: "KNOWLEDGE", size: 1.9, line: row(-10, 60, 47, 18, .8), tint: "#cfe9f3" },
  { id: "n-capital", show: [.25, .335], en: "CAPITAL", size: 1.6, line: row(2, 38, 20, 12, .5), tint: "#cfe9f3" },
  { id: "n-hub", show: [.375, .475], en: "FINNOVATION", size: 1.6, line: row(-6, -8, 29, 17, .4), tint: "#cfe9f3" },
  { id: "n-ai", show: [.63, .7], en: "AI QUANT TRADING", size: 1.4, line: [[-82, 14], [-64, 16.5], [-46, 6]], tint: "#cfe9f3" },
  { id: "n-public", show: [.712, .78], en: "PUBLIC EQUITIES", size: 1.4, line: [[44, -30], [62, -23], [82, -31]], tint: "#cfe9f3" },
  { id: "n-private", show: [.792, .86], en: "PRE-IPO INVESTMENT", size: 1.4, line: [[50, 41], [67, 57], [86, 56]], tint: "#cfe9f3" },
  { id: "n-derivatives", show: [.872, .935], en: "DERIVATIVE STRATEGIES", size: 1.3, line: row(6, 28, -34, 25, .5), tint: "#cfe9f3" }
];

start().catch(e => { console.error(e); document.documentElement.dataset.cm = "error"; const n = document.createElement("p"); n.style.cssText = "position:fixed;inset:auto 0 12% 0;text-align:center;color:#f1f8fa;font:500 16px/1.8 'Noto Sans TC',sans-serif;z-index:9"; n.textContent = "這台電腦開不起 3D 畫面：" + e.message; document.body.append(n); });
