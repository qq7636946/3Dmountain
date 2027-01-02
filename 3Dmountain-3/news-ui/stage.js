/* 2027-01-02 無縫換頁：換頁過來時依序進場（海 → 標題 → 玻璃一片一片 → 介面）；直接打開、重新整理照舊有圓環 */
/* news · 舞台（2026-12-29）：一張畫布、一個鏡頭、一個迴圈。卡片的排列照原本的 news.html：左邊高、中間大、右邊低，字在卡片正中間。
   玻璃長什麼樣在 glass.js，背景（首頁那片海和雲）在 world.js。每一格：海和雲畫進一張圖 → 卡片的影子和光疊上去 → 畫面：玻璃、玻璃以外的背景圖。
   網址參數：?card=3 從第 3 則開始、?q=high|mid|low 畫質、?dial=1 調整面板 */
import * as THREE from 'three';
const F = window.FI_NEWS, { $, NEWS, reduced, clamp, mod } = F, N = NEWS.length, Q = new URLSearchParams(location.search), S = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, D2R = Math.PI / 180;

/* ==================== 1. 可以調的數字 ==================== */
export const DIAL = {
  fov: 42, eye: .02,                       /* 鏡頭 */
  rx: 5.45, rz: 3.0, tilt: .92, lift: .16, squeeze: .20, turn: .86, roll: -.030, yaw: .055, slots: 10,   /* 原本 news.html 的排列：圓弧的寬和深、左高右低、轉多少、整片歪一點 */
  rxTall: 4.1, tiltTall: .55,              /* 直的畫面 */
  wide: .42,                               /* 正中那片最寬佔畫面寬的幾成 */
  lead: 15, land: 6.4, pull: 20,           /* 輪播：起步、落定、拖曳時跟手的快慢（越大越快）*/
  back: .10, swing: 5,                     /* 走得快時整圈往後退多少、多轉幾度 */
  look: 5.0, nod: 3.0, slide: .26, rise: .12, /* 滑鼠：玻璃轉、點頭（度）、鏡頭左右、上下 */
  float: .5                                /* 停著時輕輕晃（度）*/
};

/* ==================== 2. 畫布 ==================== */
/* 依序進場，秒數從玻璃開始進場算起：ui 上面那排、導覽、左邊刻度、右邊圓盤、下面的按鈕各在幾秒出來、end 全部結束 */
const QUIET = !!window.__LOAD__?.quiet, ENTER = { ui: { nav: .8, rail: 1.05, tele: 1.3, foot: 1.55 }, end: 2.5 };
const canvas = $('stage'), hero = $('hero'), view = { w: 1, h: 1, dpr: 1, upright: false, phone: false };
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) { F.plain(); throw e; }
const gl = renderer.getContext(), gpu = (() => { const x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; })();
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;   /* 每支著色器自己寫好螢幕的顏色 */ renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false; renderer.info.autoReset = true;
const measureView = () => { view.w = canvas.clientWidth || innerWidth; view.h = canvas.clientHeight || innerHeight; view.upright = view.h > view.w * 1.05; view.phone = view.w <= 760 && view.upright; };
measureView();
const tier = Q.get('q') || (view.phone ? 'low' : /Intel|UHD|Iris|Microsoft Basic|SwiftShader|Mali|Adreno [1-6]/i.test(gpu) ? 'mid' : 'high'), MAX = { high: 3.7e6, mid: 2.1e6, low: 1.6e6 };
let ease = 1; const pixelRatio = () => Math.min(devicePixelRatio || 1, view.phone ? 2 : 1.5, Math.sqrt((MAX[tier] || 2e6) / (view.w * view.h))) * ease;
view.dpr = pixelRatio(); renderer.setPixelRatio(view.dpr); renderer.setSize(view.w, view.h, false);
const camera = new THREE.PerspectiveCamera(DIAL.fov, view.w / view.h, .1, 80), eye = new THREE.PerspectiveCamera(DIAL.fov, view.w / view.h, .1, 80);   /* eye：不跟滑鼠動的那一個，玻璃上的字用它 */
const makeRT = () => new THREE.WebGLRenderTarget(2, 2, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false, stencilBuffer: false });
const rt = makeRT(), softA = makeRT(), softB = makeRT();                    /* rt＝背景；soft＝很小很糊的一份，玻璃邊緣滲進來的光用它 */
const rtSize = () => { const v = renderer.getDrawingBufferSize(new THREE.Vector2()); rt.setSize(v.x, v.y); for (const t of [softA, softB]) t.setSize(Math.max(16, v.x >> 3), Math.max(16, v.y >> 3)); }; rtSize();

const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const flat = new THREE.Camera(), FSQ = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }', full = (uniforms, fragmentShader, depthTest) => { const q = new THREE.Scene(), m = new THREE.Mesh(tri, new THREE.ShaderMaterial({ depthTest, depthWrite: false, uniforms, vertexShader: FSQ, fragmentShader })); m.frustumCulled = false; q.add(m); return q; };
const copyU = { t: { value: rt.texture }, k: { value: 0 } }, copy = full(copyU, 'varying vec2 v; uniform sampler2D t; uniform float k; void main(){ vec3 c = texture2D(t, v).rgb; gl_FragColor = vec4(mix(c, c * vec3(.30, .38, .46) + vec3(.018, .060, .100), k), 1.); }', true);   /* 放在最遠：玻璃蓋住的地方不必再畫一次。k＝捲到列表時背景沉下去 */
const blurU = { t: { value: null }, d: { value: new THREE.Vector2() } }, blur = full(blurU, 'varying vec2 v; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, v).rgb * .227; c += (texture2D(t, v + d * 1.385).rgb + texture2D(t, v - d * 1.385).rgb) * .316; c += (texture2D(t, v + d * 3.231).rgb + texture2D(t, v - d * 3.231).rgb) * .0705; gl_FragColor = vec4(c, 1.); }', false);
const pass = (src, dst, x, y) => { blurU.t.value = src.texture; blurU.d.value.set(x, y); renderer.setRenderTarget(dst); renderer.render(blur, flat); };

/* ==================== 4. 照片 ==================== */
async function picture(src) {
  if (!src) return null; const url = new URL(src, document.baseURI).href, o = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let t;
  try { const im = new Image(); if (new URL(url).origin !== location.origin) im.crossOrigin = 'anonymous'; im.src = url; await im.decode(); try { t = new THREE.Texture(await createImageBitmap(im, o)); t.flipY = false; } catch { t = new THREE.Texture(im); } }   /* 和列表的 <img> 共用同一份下載；解碼不佔主線 */
  catch (e) { console.warn('圖片讀不到', src); return null; }
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

/* ==================== 5. 準備 ==================== */
F.load(.18);
const shots = NEWS.map(n => picture(n.img)); let got = 0; shots.forEach(p => p.then(() => F.load(.3 + .4 * ++got / Math.max(1, N))));
let world, glass; try { const [W, G] = await Promise.all([import('./world.js'), import('./glass.js')]); F.load(.3); world = await W.createWorld({ renderer, view, tier, still: reduced }); glass = await G.createGlass({ renderer, view }); } catch (e) { console.warn('3D 載不到，改用圖片版：', e); renderer.dispose(); F.plain(); throw e; }
const size = glass.size, ring = new THREE.Scene();

const layer = $('words'), makeCard = async (n, i) => {
  const photo = await shots[i]; if (photo) renderer.initTexture(photo); const g = glass.card(i, { photo });
  g.object.matrixAutoUpdate = false; ring.add(g.object); const w = document.createElement('div'); w.className = 'w'; const p = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
  const m = p('p', 'w-m'); if (n.date) m.append(p('time', '', n.date)); if (n.c) m.append(p('span', '', n.c)); w.append(m, p('h2', 'w-t', n.title)); layer.append(w);
  return { n, i, photo, object: g.object, set: g.set, hide: g.hide, el: w, base: new THREE.Matrix4(), place: { focus: 0, spin: 0, hover: 0, open: 0, enter: 0 }, hover: 0, grow: 0, d: 9, on: false, op: -1, order: -1 };
}, cards = QUIET ? [] : await Promise.all(NEWS.map(makeCard));
F.load(.78);

/* ==================== 6. 排版：正中那片放在大標和按鈕之間，大小照原本 news.html 的算法；只有這裡讀版面 ==================== */
const box = { cx: 0, cy: 0, w: 1, h: 1, ppu: 1, ppu0: 1, dist: 6, vy: 0, heroH: 1, keep: null, calm: null }, PV = new THREE.Matrix4(), PX = new THREE.Matrix4(), SCREEN = new THREE.Matrix4(), EDGE = new THREE.Matrix4(), corner = new THREE.Vector4();
function fit() {
  const W = view.w, H = view.h, head = $('head'), acts = $('acts'), gap = view.phone ? 18 : Math.max(14, H * .022), tan = Math.tan(DIAL.fov * D2R / 2); box.heroH = hero.offsetHeight; F.heroH = box.heroH;
  const top = (N ? head.offsetTop + head.offsetHeight : H * .2) + gap, foot = (N ? acts.offsetTop : H * .8) - gap;
  let h = Math.max(150, Math.min(foot - top, W * (view.phone ? .80 : view.upright ? .62 : DIAL.wide) * size.h / size.w)), w = 1;
  const lay = () => {
    w = h * size.w / size.h; box.h = h; box.w = w; box.cx = W / 2; box.cy = (top + foot) / 2; box.ppu0 = h / size.h; box.dist = H / (2 * tan * box.ppu0); box.ppu = H / (2 * tan * (box.dist - size.d / 2)); box.vy = H / 2 + DIAL.eye * box.ppu0 - box.cy;
    for (const c of [camera, eye]) { c.fov = DIAL.fov; c.aspect = W / H; c.position.set(0, DIAL.eye, box.dist); c.rotation.set(0, 0, 0); c.setViewOffset(W, H, 0, box.vy, W, H); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
    PV.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse); SCREEN.set(W / 2, 0, 0, W / 2, 0, -H / 2, 0, H / 2, 0, 0, 1, 0, 0, 0, 0, 1); PV.premultiply(SCREEN);
  }; lay();
  /* 兩邊的卡片不壓到左邊的圓點和右邊的刻度：窄的視窗才會整組縮一點 */
  const rail = $('rail'), tele = $('tele'); if (N > 1 && rail.offsetWidth && tele.offsetWidth) {
    const L = rail.offsetLeft + 46, R = tele.offsetLeft - 10, ends = () => { let a = 1e9, b = -1e9; const o = opening.x, v = P.v; opening.x = P.v = 0; for (const d of [-1, 1]) { pose({ grow: 1, hover: 0, i: -9 }, d, 0, false, EDGE); EDGE.premultiply(PV); for (let i = 0; i < 8; i++) { corner.set((i & 1 ? .5 : -.5) * size.w, (i & 2 ? .46 : -.46) * size.h, (i & 4 ? .5 : -.5) * size.d, 1).applyMatrix4(EDGE); const x = corner.x / corner.w; a = Math.min(a, x); b = Math.max(b, x); } } opening.x = o; P.v = v; return [a, b]; };
    for (let i = 0; i < 4; i++) { const [a, b] = ends(), k = Math.min(1, (box.cx - L) / (box.cx - a), (R - box.cx) / (b - box.cx)); if (k > .997) break; h *= k; lay(); }
  }
  /* 字的框：玻璃正中間 */
  const k = box.ppu, ww = Math.round(glass.safe.w * k), hh = Math.round(glass.safe.h * k); PX.set(1 / k, 0, 0, -ww / 2 / k, 0, -1 / k, 0, hh / 2 / k, 0, 0, 1, size.d / 2, 0, 0, 0, 1);
  for (const c of cards) { c.el.style.width = ww + 'px'; c.el.style.height = hh + 'px'; }
  /* 雲讓開的地方、海靜一點的地方 */
  const t = head.firstElementChild.firstElementChild.getBoundingClientRect(), A = acts.getBoundingClientRect(), off = scrollY; box.keep = { left: box.cx - w * .60, right: box.cx + w * .60, top: head.offsetTop + 10, bottom: foot }; box.calm = [[W / 2 - 210, head.offsetTop, W / 2 + 210, head.offsetTop + head.offsetHeight, 1], [A.left, acts.offsetTop, A.right, acts.offsetTop + acts.offsetHeight, .7]]; void t; void off;
  if (opening.to) aim();
}
const toWorld = (px, py) => [(px - view.w / 2) / box.ppu0, DIAL.eye + (view.h / 2 - box.vy - py) / box.ppu0];

/* ==================== 7. 輪播：所有操作只改 goal，後面同一個動作走過去、慢慢停下，不會彈 ==================== */
let goal = clamp((parseInt(Q.get('card'), 10) || 1) - 1, 0, Math.max(0, N - 1)), lead = goal, leadV = 0, pos = goal, vel = 0, now = -1, landK = DIAL.land; const cyclic = N >= 3, cur = () => mod(Math.round(goal), Math.max(1, N));
const spring = (o, to, k, dt) => { const d = o.x - to, t = o.v + k * d, e = Math.exp(-k * dt); o.x = to + (d + t * dt) * e; o.v = (o.v - k * t * dt) * e; };   /* 剛好不會衝過頭的彈簧 */
const A = { x: goal, v: 0 }, P = { x: goal, v: 0 };
const settle = first => { if (!N) return; const k = cur(); if (k !== now) { now = k; F.index(k, first); if (!first) world.ring(); } };
function go(k) { let s = mod(k, N) - cur(); if (cyclic) { if (s > N / 2) s -= N; if (s < -N / 2) s += N; } if (!s) return; goal = Math.round(goal) + s; if (reduced) { A.x = P.x = goal; A.v = P.v = 0; } settle(); wake(); }
const move = s => { if (N < 2) return; if (cyclic) go(cur() + s); else go(clamp(cur() + s, 0, N - 1)); };

/* 打開一則：正中那片飛到文章左邊 */
const opening = { x: 0, v: 0, to: 0, k: 0, px: 0, py: 0, s: 1 };
function aim() { const r = F.picRect(), s = Math.min(r.w / box.w, r.h / box.h); [opening.px, opening.py] = toWorld(r.x + r.w / 2, r.y + r.h / 2); opening.s = s; }
const open = k => { if (k !== cur()) go(k); opening.k = k; opening.to = 1; aim(); if (reduced) opening.x = 1; wake(); }, shut = () => { opening.to = 0; if (reduced) opening.x = 0; wake(); };

/* ==================== 8. 滾輪、拖曳、按鍵 ==================== */
const mouse = { x: 0, y: 0, sx: 0, sy: 0, px: -1, py: -1, in: false }; let drag = null, awake = performance.now(), wheelAt = 0, wheelSum = 0, wheelT = 0, wheelAbs = 0, hot = null;
const wake = () => { awake = performance.now(); };
addEventListener('wheel', e => {
  if (e.ctrlKey || F.isOpen() || F.state.menu) return; wake(); const t = performance.now(), d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX, px = e.deltaMode ? d * 32 : d, abs = Math.abs(px), fading = t - wheelT < 130 && abs < wheelAbs * .985; wheelT = t; wheelAbs = abs;
  if (F.riding()) { e.preventDefault(); return; }
  if (scrollY > 1) { wheelAt = t; return; }                            /* 在列表裡、往回捲的路上：網頁自己捲 */
  if (!N || (d < 0 && (!cyclic && cur() === 0 || cur() === 0) && t - wheelAt > 420)) return;
  e.preventDefault(); if (t - wheelAt < 400 || fading) return;         /* 滾一格（觸控板滑一下）換一則；慣性不算 */
  wheelSum = Math.sign(px) === Math.sign(wheelSum) ? wheelSum + px : px; if (Math.abs(wheelSum) < 18) return; wheelAt = t; wheelSum = 0;
  if (d > 0 && (N < 2 || cur() === N - 1)) F.glide(F.listTop()); else move(d > 0 ? 1 : -1);
}, { passive: false });
const reach = () => Math.min(view.phone ? view.w * .66 : 640, view.w * .5);   /* 拖多遠等於換一則 */
canvas.addEventListener('pointerdown', e => { if (e.button || !N) return; wake(); drag = { x: e.clientX, from: goal, at: P.x, t: performance.now(), last: e.clientX, v: 0, moved: false }; try { canvas.setPointerCapture(e.pointerId); } catch { } });
addEventListener('pointermove', e => {
  wake(); mouse.in = true; mouse.px = e.clientX; mouse.py = e.clientY; if (e.pointerType === 'mouse') { mouse.x = e.clientX / view.w * 2 - 1; mouse.y = 1 - e.clientY / view.h * 2; } if (!drag) return;
  const dx = e.clientX - drag.x, t = performance.now(); if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; drag.x = e.clientX; drag.at = P.x; canvas.classList.add('is-drag'); return; }
  drag.v = drag.v * .55 + (e.clientX - drag.last) / Math.max(1, t - drag.t) * .45; drag.last = e.clientX; drag.t = t;
  if (drag.moved && N > 1) { let v = drag.at - (e.clientX - drag.x) / reach(); if (!cyclic) { const L = N - 1; v = v < 0 ? v * .32 : v > L ? L + (v - L) * .32 : v; } goal = v; settle(); }
}, { passive: true });
const drop = e => {
  if (!drag) return; const g = drag; drag = null; wake(); canvas.classList.remove('is-drag');
  if (g.moved && N > 1) { const flick = performance.now() - g.t > 90 ? 0 : -g.v * 1000 / reach(), start = Math.round(g.from); let v = goal + clamp(flick * .22, -.8, .8), k = Math.round(v); if (Math.abs(goal - start) < 1) k = clamp(k, start - 1, start + 1); if (k === start && Math.abs(goal - start) > .16) k = start + Math.sign(goal - start); goal = cyclic ? k : clamp(k, 0, N - 1); if (reduced) { A.x = P.x = goal; A.v = P.v = 0; } settle(); return; }
  if (e.type !== 'pointerup' || g.moved) return; const c = pick(e.clientX, e.clientY); if (!c) return; if (c.i === cur() && Math.abs(P.x - goal) < .3) F.visit(c.n, e.clientX, e.clientY); else go(c.i);
};
addEventListener('pointerup', drop); addEventListener('pointercancel', drop); document.documentElement.addEventListener('pointerleave', () => { mouse.in = false; mouse.x = mouse.y = 0; mouse.px = -1; wake(); });
addEventListener('keydown', e => { wake(); if (F.state.menu) return; if (e.key === 'Escape') return F.closeSheet(); if (F.isOpen() || e.ctrlKey || e.metaKey || e.altKey || scrollY > innerHeight * .5) return; const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s) { e.preventDefault(); move(s); } });
/* 滑鼠點在哪一片：直接用每片的平面算，不掃模型 */
const inv = new THREE.Matrix4(), ro = new THREE.Vector3(), rd = new THREE.Vector3();
function pick(px, py) { if (px < 0) return null; const nx = px / view.w * 2 - 1, ny = 1 - py / view.h * 2; let best = null, far = 1e9; for (const c of cards) { if (!c.object.visible || c.place.enter < .5) continue; inv.copy(c.object.matrix).invert(); ro.copy(camera.position).applyMatrix4(inv); rd.set(nx, ny, .5).unproject(camera).applyMatrix4(inv).sub(ro); const t = -ro.z / rd.z; if (t > 0 && t < far && Math.abs(ro.x + rd.x * t) < size.w / 2 && Math.abs(ro.y + rd.y * t) < size.h / 2) { best = c; far = t; } } return best; }

/* ==================== 9. 每一格 ==================== */
const q = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), v3 = new THREE.Vector3(), one = new THREE.Vector3(), WM = new THREE.Matrix4(), T = { t: 0, w: 0, began: -1, enter: 0, last: 0, frame: 0, owe: 0, half: 0, fresh: 3 }, sorted = [];
let sy = scrollY, shown = true;
/* 一片玻璃在哪裡。d＝離正中幾個位置；live＝加上滑鼠和輕晃（字用的那一份不加）*/
function pose(c, d, p, live, out) {
  const a = Math.abs(d), s = Math.sign(d), up = 1 - c.grow, o = opening.x * (c.i === opening.k ? 1 : 0), oth = opening.x * (c.i === opening.k ? 0 : 1), near = Math.max(0, 1 - a), sp = clamp(P.v / 3, -1, 1), hv = live ? c.hover : 0, D = DIAL;
  const th = d * Math.PI * 2 / Math.max(N, D.slots), tv = th + D.squeeze * Math.sin(th), far = S(a, 1, 2), rx0 = view.upright ? D.rxTall : D.rx, tl = view.upright ? D.tiltTall : D.tilt;   /* 這幾行就是原本 news.html 的位置 */
  let x = rx0 * Math.sin(tv) * (1 + .16 * far + .10 * p) + s * oth * size.w * .5, y = -tl * Math.sin(th) + D.lift * (1 - Math.cos(th)) - up * up * .62, z = D.rz * Math.cos(tv) - D.rz - 1.9 * far - up * .9 - Math.abs(sp) * D.back * size.w - oth * 2.4 + hv * .08;
  let rx = .024 * Math.cos(th) - .022 - p * .30 - up * .10, ry = tv * D.turn + D.yaw * near - sp * D.swing * D2R * (1 - .5 * near), rz = D.roll, k = 1 - .0625 * Math.min(2.6, a); y += p * box.heroH / box.ppu0 * (1 + .06 * a); z -= p * .5;
  if (o) { x += (opening.px - x) * o; y += (opening.py - y) * o; z += (0 - z) * o; ry += (.15 - ry) * o; rx *= 1 - o; rz *= 1 - o; k += (opening.s - k) * o; }
  if (live) { const m = .25 + .75 * near; ry += (mouse.sx * D.look * m + Math.sin(T.t * .52 + c.i * 1.9) * D.float) * D2R; rx += (-mouse.sy * D.nod * m + Math.cos(T.t * .43 + c.i * 1.3) * D.float * .6) * D2R; y += Math.sin(T.t * .8 + c.i * 1.7) * .016 * c.grow; if (a > .5) ry -= s * hv * .10; }
  eul.set(rx, ry, rz); q.setFromEuler(eul); out.compose(v3.set(x, y, z), q, one.setScalar(k)); return out;
}
function words(c, a, p) {
  const op = (1 - .22 * S(a, .24, .92)) * (1 - S(a, 1.10, 1.5)) * S(c.grow, .72, 1) * (1 - S(opening.x, .02, .3)) * (1 - S(p, .12, .62)), on = op > .004; if (on !== c.on) { c.on = on; c.el.classList.toggle('is-on', on); } if (!on) return;
  const o = Math.round(op * 100) / 100; if (o !== c.op) c.el.style.opacity = c.op = o; WM.multiplyMatrices(PV, c.base).multiply(PX); const m = WM.elements, w = m[15], f = v => +(v / w).toFixed(6), s = `matrix3d(${f(m[0])},${f(m[1])},0,${f(m[3])},${f(m[4])},${f(m[5])},0,${f(m[7])},0,0,1,0,${(m[12] / w).toFixed(3)},${(m[13] / w).toFixed(3)},0,1)`; if (s !== c.tf) c.el.style.transform = c.tf = s;
}
function step(dt, still) {
  T.t += dt; if (T.began >= 0) { T.w += dt; T.enter = Math.min(1, T.enter + dt / 1.8); }
  const kp = drag?.moved ? DIAL.pull : DIAL.land; landK += (kp - landK) * (1 - Math.exp(-dt * 9)); if (drag?.moved) { A.x = goal; A.v = 0; } else spring(A, goal, DIAL.lead, dt); spring(P, A.x, landK, dt); if (Math.abs(P.x - goal) < 2e-4 && Math.abs(P.v) < 1e-3 && !drag) { P.x = A.x = goal; P.v = A.v = 0; if (cyclic && Math.abs(goal) > N * 40) { goal = mod(goal, N); P.x = A.x = goal; } }
  spring(opening, opening.to, 5.4, dt); if (Math.abs(opening.x - opening.to) < 4e-4 && Math.abs(opening.v) < 2e-3) { opening.x = opening.to; opening.v = 0; }
  const k = 1 - Math.exp(-dt * 4.6); mouse.sx += (mouse.x - mouse.sx) * k; mouse.sy += (mouse.y - mouse.sy) * k; const p = clamp(sy / box.heroH);
  camera.position.set(mouse.sx * DIAL.slide, DIAL.eye + mouse.sy * DIAL.rise, box.dist); camera.rotation.set(0, Math.atan2(mouse.sx * DIAL.slide, box.dist + 1.2), 0); camera.updateMatrixWorld();
  const h = drag || F.isOpen() || F.state.menu || p > .5 || !mouse.in || T.began < 0 || T.ghost ? null : pick(mouse.px, mouse.py); if (h !== hot) { hot = h; canvas.classList.toggle('is-hot', !!h); F.cursor?.(h ? 1.5 : 1); }
  sorted.length = 0; const spin = P.v, end = cyclic ? Math.min(1.8, N / 2 - .04) : 1.8, from = Math.max(1.01, end - .52);
  for (const c of cards) {
    let d = c.i - P.x; if (cyclic) d = mod(d + N / 2, N) - N / 2; const a = Math.abs(d), edge = 1 - S(a, from, end); c.d = d;   /* 繞到最後面換邊時看不見 */
    if (T.began >= 0) { const w = T.w - (T.wait || 0) - .13 * Math.min(2, a); c.grow = reduced ? (w > 0 ? 1 : 0) : w <= 0 ? 0 : Math.min(1, 1 - Math.pow(1 - Math.min(1, w / 1.55), 4)); }
    const o = opening.x * (c.i === opening.k ? 0 : 1), enter = clamp(c.grow * 1.25) * edge * (1 - S(o, .05, .8)) * (1 - S(p, .78, .98)); c.object.visible = shown && enter > .003 && a < 2.5; c.hover += ((hot === c ? 1 : 0) - c.hover) * (1 - Math.exp(-dt * 7));
    pose(c, d, p, false, c.base); if (c.object.visible) { pose(c, d, p, true, c.object.matrix); c.object.matrixWorldNeedsUpdate = true; const s = c.place; s.focus = Math.max(0, 1 - a); s.spin = spin; s.hover = c.hover; s.open = c.i === opening.k ? opening.x : 0; s.enter = enter; c.set(s, camera); sorted.push(c); } else c.hide();
    if (!T.ghost) words(c, a, p);
  }
  sorted.sort((a, b) => Math.abs(a.d) - Math.abs(b.d));   /* 玻璃不透明：從前面畫到後面，被擋住的不必算 */
  sorted.forEach((c, i) => { if (c.order !== i) { c.order = i; c.object.traverse(o => { o.renderOrder = i * 10 + (o.userData.order || 0); }); } });
  const x = T.from !== undefined && T.w < 3 && goal === T.from ? Math.max(P.x, goal) : P.x; if (!T.ghost) F.flow(cyclic ? x : clamp(x, 0, N - 1));   /* 進場時玻璃從旁邊滑進來，刻度不跟著倒退 */ glass.update(dt, T.t);
}
/* 背景：海和雲 → 卡片的影子和透出來的光 → 縮小糊一份 */
function air() { world.render(rt); if (sorted.length) { renderer.setRenderTarget(rt); renderer.render(glass.halos, camera); } pass(rt, softA, 2 / rt.width * 2, 0); pass(softA, softB, 0, 1.6 / softA.height); }
function paint() { if (sorted.length) glass.before(rt.texture, softB.texture); copyU.k.value = N ? S(clamp(sy / box.heroH), .10, 1) : 1; renderer.setRenderTarget(null); renderer.clear(true, true, false); if (sorted.length) renderer.render(ring, camera); renderer.render(copy, flat); }
function draw() { air(); paint(); }
const moving = () => !!drag || Math.abs(P.x - goal) > 2e-4 || Math.abs(P.v) > 1e-3 || opening.x !== opening.to || T.w < 3.4 || F.riding();
let still = false, turn = 0, page = scrollY; addEventListener('scroll', () => { page = scrollY; }, { passive: true });   /* 每格直接讀 scrollY 會逼瀏覽器多排一次版 */
function loop(t) {
  requestAnimationFrame(loop); const live = T.early && T.began < 0; const raw = Math.min(.1, (t - (T.last || t)) / 1000); T.last = t; if (T.began < 0 && !T.fresh && !live) return;
  const want = F.riding() || T.fresh ? scrollY : page, inList = want >= box.heroH && sy >= box.heroH; if (want !== sy) wake(); govern(raw);
  if (F.state.menu && !moving() && !T.fresh) return;                    /* 選單蓋住整個畫面：不畫 */
  if (inList && !T.fresh && still) { sy = want; return; }               /* 列表：背景停在最後一格，不再畫 */
  const quiet = !moving() && want === sy && t - awake > 1400; T.owe = Math.min(.1, T.owe + raw);
  if (quiet && !T.fresh) { if (F.isOpen() || reduced && T.w > 4) { T.owe = 0; return; } if (t - T.half < 9.5) return; T.half = t; if (turn ^= 1) { air(); return; } }   /* 停著：一格畫海、一格畫玻璃；看文章時不畫。螢幕一秒 120 格的也照一秒 60 格的走，不多畫一倍（2027-01-02） */
  if (T.ghosts?.length && !F.state.menu) ghost(T.ghosts.shift());
  const dt = Math.min(.05, T.owe); T.owe = 0; sy = want; shown = sy < box.heroH; step(dt); world.step(dt, { mx: mouse.sx, v: P.v }); if (!quiet || T.fresh) air(); paint(); if (T.fresh) T.fresh--; still = inList;
}

/* 太慢就把解析度降一階：只在停下來的時候換，不在動的時候換 */
const slow = { n: 0, bad: 0, at: 0 }; function govern(raw) { if (T.began < 0 || document.hidden || T.w < 4) return; if (Math.abs(P.v) > .4) { slow.n++; if (raw > .026) slow.bad++; } else if (slow.n) { if (slow.n > 24 && slow.bad / slow.n > .3 && ease > .62) slow.at++; else if (slow.n > 24) slow.at = 0; slow.n = slow.bad = 0; if (slow.at >= 2) { slow.at = 0; ease *= .84; resize(true); } } }

/* ==================== 10. 視窗大小、開場、離開 ==================== */
function resize(force) {
  const w = view.w, h = view.h; measureView(); view.dpr = pixelRatio(); if (force || w !== view.w || h !== view.h || Math.abs(renderer.getPixelRatio() - view.dpr) > .001) { renderer.setPixelRatio(view.dpr); renderer.setSize(view.w, view.h, false); rtSize(); }
  fit(); world.resize(view, box.keep, box.calm); T.fresh = 2; still = false; wake();
}
let rz = 0; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => resize()); });
if (F.gaveUp) { renderer.dispose(); renderer.forceContextLoss(); throw new Error('3D 來得太慢，頁面已改用圖片版'); }
F.drive = { go, move, open, shut, wake, moving };
{ const o = goal; now = -1; settle(true); goal = o; }
const nap = ms => new Promise(r => setTimeout(r, ms)), warmed = QUIET ? null : Promise.race([F.fonts, nap(1500)]).then(() => F.walked).then(() => { fit(); return F.warm(); });   /* 海的圖在準備時，同時把頁面上的字和按鈕走一遍 */
await F.walked; fit(); await Promise.all([world.ready, glass.ready].map(p => Promise.race([Promise.resolve(p).catch(e => console.warn(e)), new Promise(r => setTimeout(r, 6000))]))); world.resize(view, box.keep, box.calm); F.load(.88);
const tick = () => new Promise(r => { const t = setTimeout(r, 50); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
/* 先在載入畫面後面把每個位置、每種狀態都畫過一次：第一次換卡、第一次打開文章都不必再準備東西 */
async function rehearse() {
  try { await Promise.race([Promise.all([renderer.compileAsync(ring, camera), renderer.compileAsync(glass.halos, camera), renderer.compileAsync(copy, flat), renderer.compileAsync(blur, flat)]), new Promise(r => setTimeout(r, 5000))]); } catch (e) { console.warn(e); }
  const turned = !!window.__TURN_IN__ && !window.__LOAD__, flow = F.flow; if (turned) { layer.style.opacity = .004; F.flow = () => { }; }   /* 換頁過來時沒有載入畫面擋著：字和刻度先別讓人看到 */
  const keep = [P.x, A.x, goal]; T.began = 0; T.w = 9; T.enter = 1; T.wait = 0; for (const c of cards) c.grow = 1;
  for (let i = 0; i < Math.max(1, N); i++) { P.x = A.x = goal = keep[2] + i + (i ? .5 : 0); step(0); T.w = 9; draw(); await tick(); }
  P.x = A.x = goal = keep[2]; opening.k = cur(); opening.x = opening.to = .5; step(0); draw(); await tick(); opening.x = opening.to = 0; opening.v = 0; const s = sy; sy = box.heroH * .5; step(0); draw(); await tick(); sy = s;
  /* 量一次：這台電腦畫一格要多久。太久就先降解析度，不等它卡 */
  const px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); P.x = A.x = goal = keep[2] + .5; step(0); draw(); sync(); for (let r = 0; r < 3; r++) { let ms = 99; for (let j = 0; j < 4; j++) { const t = performance.now(); for (let i = 0; i < 3; i++) draw(); sync(); ms = Math.min(ms, (performance.now() - t) / 3); if (ms < 8) break; } F.cost = +ms.toFixed(2); if (ms < 12.4 || ease < .66) break; ease *= Math.max(.72, Math.sqrt(10.5 / ms)); resize(true); draw(); sync(); await tick(); }   /* 顯示卡剛醒來比較慢：取最快的一次 */
  P.x = A.x = goal = keep[2]; P.v = A.v = 0; T.began = -1; T.w = 0; T.enter = 0; T.t = 0; for (const c of cards) { c.grow = 0; } step(0); draw(); if (turned) { F.flow = flow; layer.style.opacity = ''; }
}
if (!QUIET) { await rehearse(); F.load(.95); await warmed; await Promise.race([F.edgeReady, nap(2500)]); fit(); step(0); draw(); await F.full(); await tick(); }
function begin() { T.from = goal; T.began = 1; T.w = 0; T.enter = reduced ? 1 : 0; T.wait = reduced || QUIET ? 0 : N ? .55 : .3; if (!reduced && N > 1) { P.x = A.x = goal - 1.15; P.v = A.v = 0; } wake(); }
if (QUIET) { if (gl.getExtension) await Promise.race([Promise.all([renderer.compileAsync(copy, flat), renderer.compileAsync(blur, flat)]), nap(3000)]).catch(() => { }); T.early = true; step(0); draw(); await tick(); }
T.fresh = 2; requestAnimationFrame(loop);
/* 預演：同一格裡先畫別的位置，再畫回現在這一格，螢幕上只看得到後面那張。第一次畫到才要準備的東西，不會等到換卡才頓。順便請顯示卡記下畫一格多久（不用停下來等） */
const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2'); let asked = null;
function ghost(g) {
  const s = [P.x, P.v, A.x, A.v, goal, T.began, T.w, T.enter, sy, opening.k, opening.x, opening.to, opening.v, shown], v = P.v; T.ghost = true;
  P.x = A.x = goal = s[4] + (g.at || 0); P.v = A.v = 0; T.began = 0; T.w = 9; T.enter = 1; if (g.open) { opening.k = mod(Math.round(s[4]), N); opening.x = opening.to = g.open; } if (g.down) { sy = box.heroH * g.down; }
  step(0); const q = g.time && timer && !asked ? gl.createQuery() : null; if (q) gl.beginQuery(timer.TIME_ELAPSED_EXT, q); draw(); if (q) { gl.endQuery(timer.TIME_ELAPSED_EXT); asked = q; }
  [P.x, P.v, A.x, A.v, goal, T.began, T.w, T.enter, sy, opening.k, opening.x, opening.to, opening.v, shown] = s; for (const c of cards) c.grow = 0; T.ghost = false; void v;
}
/* 無縫（turn/load.js）：海已經在動了，圖化開；玻璃一片一片準備好，從旁邊依序進場，再來是介面 */
async function quiet() {
  const H = document.documentElement, L = window.__LOAD__, TN = window.__TURN__; window.__TURN_PUSH__?.(renderer.domElement); H.classList.add('in-top'); TN?.ready ? TN.ready() : L.done();
  const spare = async n => { while (n--) await tick(); };
  for (let i = 0; i < N; i++) { cards.push(await makeCard(NEWS[i], i)); await tick(); } fit();
  await Promise.race([Promise.all([renderer.compileAsync(ring, camera), renderer.compileAsync(glass.halos, camera)]).catch(e => console.warn(e)), nap(4000)]);
  if (N) { T.ghosts = [{ at: 0 }, { at: .5, time: 1 }, ...Array.from({ length: N - 1 }, (_, i) => ({ at: i + 1 + .5 })), { open: .5 }, { down: .5 }]; while (T.ghosts.length) await tick(); }
  if (asked) { for (let i = 0; i < 20 && !gl.getQueryParameter(asked, gl.QUERY_RESULT_AVAILABLE); i++) await tick(); if (gl.getQueryParameter(asked, gl.QUERY_RESULT_AVAILABLE) && !gl.getParameter(timer.GPU_DISJOINT_EXT)) { const ms = F.cost = +(gl.getQueryParameter(asked, gl.QUERY_RESULT) / 1e6).toFixed(2); if (ms > 12.4) { ease *= Math.max(.66, Math.sqrt(10.5 / ms)); resize(true); await spare(2); } } gl.deleteQuery(asked); }
  if (window.__TURN_GATE__) { await TN?.gate?.(true); await nap(240); }
  F.reveal(begin); TN?.parts ? TN.parts(ENTER.ui, ENTER.end) : H.classList.add('is-all');
  await nap(ENTER.end * 1000 + 700); F.still = async () => { while (moving() || F.state.menu || document.hidden || performance.now() - awake < 2400) await nap(250); }; await F.still(); F.warm().catch(e => console.warn('先走一遍：', e));
}
window.__TURN_PAGE__ ||= { enter() { } }; addEventListener('pageshow', e => { if (e.persisted) { T.fresh = 3; still = false; wake(); } });
if (window.__TURN__?.tune) window.__TURN__.tune.still = 900;   /* 換頁的水面慢慢化開，露出這片海 */
if (QUIET) quiet().catch(e => { console.warn('依序進場：', e); F.reveal(begin); document.documentElement.classList.add('is-all'); });
else {
if (window.__TURN_IN__) { window.__TURN_PUSH__?.(renderer.domElement); if (!window.__LOAD__) await window.__TURN__?.calm?.(); }   /* 換頁過來（2027-01-01）：海和第一張圖同一個大小接著推近；連續幾格都順了，卡片才進場、圖才化開 */
F.reveal(begin); if (!window.__LOAD__) requestAnimationFrame(() => requestAnimationFrame(() => window.__TURN__?.ready?.()));
}
/* 離開時馬上把顯示卡的記憶體還回去（首頁要用）*/
addEventListener('pagehide', e => { if (!e.persisted) { try { world.dispose(); glass.dispose(); } catch { } renderer.dispose(); renderer.forceContextLoss(); } });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); F.drive = null; F.plain(); });
F.fonts.then(() => { fit(); world.resize(view, box.keep, box.calm); T.fresh = 2; });
window.__NEWS__ = { THREE, renderer, camera, world, glass, cards, DIAL, box, view, tier, fit, P, opening, T, step, draw, air, paint, rt, get ease() { return ease; }, redo() { fit(); glass.look(); T.fresh = 2; wake(); } };

/* ==================== 11. 調整面板（網址加 ?dial=1）==================== */
if (Q.get('dial') === '1') {
  const tune = world.tune, pull = (o, k) => ({ get: () => o[k], set: v => { o[k] = v; } }), redo = () => window.__NEWS__.redo();
  const stage = { wide: '正中那片：寬', rx: '左右分開多少', tilt: '左高右低', turn: '旁邊轉多少', roll: '整片歪一點', lead: '換卡：起步快慢', land: '換卡：落定快慢', pull: '拖曳跟手', back: '走快時往後退', swing: '走快時多轉', look: '滑鼠：玻璃轉多少', nod: '滑鼠：玻璃點頭', slide: '滑鼠：鏡頭左右', rise: '滑鼠：鏡頭上下', float: '停著時輕晃' };
  const glassZh = { ior: '折射率', spread: '邊緣色散', tint: '玻璃水藍', gloss: '表面反光', sheen: '正面窗光', line: '稜線亮度', print: '照片亮度', shade: '字後面壓暗', rim: '四邊滲光', halo: '透出來的光', shadow: '底下的影子' }, seaZh = { sun: '水面陽光', sunR: '陽光範圍', vig: '四周壓暗', exp: '海的亮度', birds: '海鷗', cloud: '雲的濃度' };
  const rows = [['排列和輪播', Object.keys(stage).map(k => [stage[k], pull(DIAL, k)]), redo], ['玻璃', Object.keys(glassZh).map(k => [glassZh[k], pull(glass.params, k)]), redo], ['海和雲', Object.keys(seaZh).map(k => [seaZh[k], pull(tune, k)]), wake]];
  const box = document.createElement('div'), all = []; box.style.cssText = 'position:fixed;right:20px;top:112px;width:264px;max-height:calc(100vh - 150px);overflow:auto;z-index:60;padding:14px 16px;border-radius:18px;background:rgb(8 32 52/.86);color:#fff;font:12px/1.5 "DM Sans","Noto Sans TC",sans-serif;scrollbar-width:thin;user-select:none';
  for (const [name, list, after] of rows) { if (!list.length) continue; const d = document.createElement('details'); d.open = name === '玻璃'; const h = document.createElement('summary'); h.textContent = name; h.style.cssText = 'cursor:pointer;padding:6px 0;font-weight:500'; d.append(h);
    for (const [label, o] of list) { const v = o.get(), r = Math.abs(v) || .1, l = document.createElement('label'), t = document.createElement('span'), n = document.createElement('b'), i = document.createElement('input'), put = x => { n.textContent = +(+x).toFixed(4); }; l.style.cssText = 'display:grid;grid-template-columns:1fr auto;margin:4px 0'; t.textContent = label; put(v); i.type = 'range'; i.step = 'any'; i.min = v < 0 ? v - r * 1.5 : 0; i.max = v < 0 ? v + r * 1.5 : r * 2.5; i.value = v; i.style.cssText = 'grid-column:1/-1;width:100%;accent-color:#8fdcf2'; i.oninput = () => { o.set(+i.value); put(i.value); after(); }; l.append(t, n, i); d.append(l); all.push(() => { o.set(v); i.value = v; put(v); }); } box.append(d); }
  const btn = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = 'margin:10px 8px 2px 0;padding:8px 14px;border-radius:99px;background:rgb(255 255 255/.16);color:#fff'; b.onclick = () => f(b); box.append(b); };
  btn('複製參數', async b => { const t = JSON.stringify({ stage: DIAL, glass: { ...glass.params }, world: tune }, null, 1); try { await navigator.clipboard.writeText(t); b.textContent = '已複製'; } catch { prompt('複製這一段', t); } setTimeout(() => { b.textContent = '複製參數'; }, 1400); });
  btn('全部還原', () => { all.forEach(f => f()); redo(); }); for (const k of ['wheel', 'keydown', 'pointerdown']) box.addEventListener(k, e => e.stopPropagation()); document.body.append(box);
}
