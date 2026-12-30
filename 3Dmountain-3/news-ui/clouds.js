/* 首頁那層雲的一份（從 index-v4/end/clouds.js 拷來）*/
/* 最新消息四周的雲，和蓋滿、散開、露出地球那一段（直接畫在我們的畫面上，不用第二張畫布）
   2026-12-26 改成薄霧：三層同一張圖（clouds-v4.webp：紅＝遮住多少、綠＝亮度、藍＝細碎的亂流，用 bake/cloud/mist.py 算的），亂流輕輕推另外兩層、慢慢啃掉薄的邊
   P 0–2：雲從右邊飛進來，停在四周；2–3：蓋滿（2.44 換成地球）再散開 */
import * as THREE from "three";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const GRADE = `vec3 grade(vec3 c){ float l=dot(c,vec3(.2126,.7152,.0722)); return (vec3(l)+(c-vec3(l))*.93)*vec3(1.00075,1.00015,.99925); }`;   /* 首頁後半的調色 */
const VERT = `
uniform float uZoom, uTime, uTex;
uniform vec2 uRes, uAt[3];
varying vec2 vQ, vA, vB, vC;
varying vec3 vL;
// slow curls, three sizes, each going its own way: the sheets are stirred, not slid
vec2 at(vec2 uv, float scale, vec2 off, float k, float ph) {
  vec2 q = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0), w = q * k; float t = uTime * 0.10;
  vec2 bend = vec2(sin(w.y * 3.1 + t + ph) + 0.6 * sin(w.x * 2.3 - w.y * 4.3 - t * 1.4 + ph * 2.0) + 0.32 * sin(w.y * 9.1 + w.x * 3.7 + t * 2.3 - ph), sin(w.x * 2.7 - t * 0.9 + ph * 1.7) + 0.6 * sin(w.x * 4.1 + w.y * 2.9 + t * 1.2 - ph) + 0.32 * sin(w.x * 8.3 - w.y * 4.9 - t * 2.1 + ph * 1.3));
  return ((q + bend * 0.030) / scale + 0.5 + off) * vec2(0.5, 1.0);
}
void main() {
  vQ = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  vec3 z = mix(vec3(2.3, 3.3, 1.55), vec3(0.62, 0.86, 0.47), uZoom);
  vA = at(uv, z.x, vec2(0.0, 0.11) + uAt[0], 1.0, 0.0);
  vB = at(uv + 0.17, z.y, vec2(0.0, 0.37) + uAt[1], 1.3, 2.1);
  vC = at(uv + 0.41, z.z, vec2(0.0, 0.27 + uTime * 0.011) + uAt[2] * 1.6, 0.8, 4.4); // rises a little: the fine air it carries crosses the other two
  vL = max(log2(uTex / z) - 0.5, vec3(0.0)); // which size of the picture to read: said by hand, so a skipped read is really skipped
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
const FRAG = `
uniform sampler2D uDeck;
uniform float uCover, uPart, uFill, uFlat, uSide;
uniform vec4 uGap, uBank;
uniform vec2 uRest;
varying vec2 vQ, vA, vB, vC;
varying vec3 vL;
// how much a sheet hides: starts from nothing, closes late, so a cloud has no outline
float body(float s, float t) { float x = max(s - t, 0.0) * 2.8; return 1.0 - exp(-x * sqrt(x)); }
// the fine air eats the thin parts; clear sky and the thick middle stay as they are
float worn(float s, float n) { return s + n * s * (1.0 - s) * 3.4; }
void main() {
  vec2 q = vQ;
  // the middle stays clear for the words: nothing is read or drawn there
  float e = 9.0;
  if (uRest.x > 0.001) { e = length((q - uGap.xy) * uGap.zw); if (uRest.x > 0.999 && e + 0.26 <= uRest.y) discard; }
  // the third sheet is read first: its blue channel is fine air, it bends the other two a little and wears their edges
  vec3 m3 = textureLod(uDeck, vC, vL.z).rgb; float n = m3.b - 0.5; vec2 w = vec2(0.012, -0.020) * n;
  vec2 m1 = textureLod(uDeck, vA + w, vL.x).rg, m2 = vec2(0.0, 1.0);
  float s1 = worn(m1.r, n), torn = (s1 - 0.5) * 0.34 + n * 0.10;
  // the bank comes in from the right, the near sheet first; its edge is not a line: the thin parts are not there yet
  vec3 late = vec3(0.0), on = vec3(1.0);
  if (uBank.x > -8.0) {
    vec3 here = smoothstep(vec3(0.0), vec3(1.0), (q.x + torn * uBank.z - uBank.x + vec3(0.0, 0.5, 1.0) * uBank.w) / uBank.y);
    late = (1.0 - here) * 0.75; on = smoothstep(vec3(0.0), vec3(0.3), here);
  }
  float thr = uPart * 0.62 - uFill * 0.24; // as they close the clouds grow, they do not fog over
  // the opening starts right of the middle and reaches the right edge first; round the words it thins the clouds, it does not cut them
  vec2 k = q - vec2(uSide, 0.0); k.x *= k.x > 0.0 ? 0.6 : 1.0;
  float open = mix(1.0, smoothstep(uPart * 1.3 - 0.35, uPart * 1.3 + 0.18, length(k) + torn), smoothstep(0.024, 0.2, uPart)), thin = 0.0;
  if (uRest.x > 0.001) { e = smoothstep(uRest.y - 0.08, uRest.y + 0.80, e + torn * 0.8); open = mix(open, smoothstep(0.0, 0.45, e), uRest.x); thin = (1.0 - e) * 0.75 * uRest.x; }
  float d1 = body(s1, thr - 0.10 + late.x + thin) * on.x, r1 = 1.0 - d1, d2 = 0.0;
  if (r1 > 0.02) { m2 = textureLod(uDeck, vB - w, vL.y).rg; d2 = body(worn(m2.r, -n), thr - 0.02 + late.y + thin) * on.y; } // nothing of it shows under a closed sheet
  float d3 = body(worn(m3.r, n), thr + 0.06 + late.z + thin) * 0.75 * on.z, r2 = r1 * (1.0 - d2), r3 = r2 * (1.0 - d3);
  float full = min(uFill * 1.045, 1.0), dens = mix(1.0 - r3, 1.0, full); // 換景那一刻是 1：一點都不透
  // 2026-12-25 客戶：「雲可以帶點透明不用那麼白」：薄的地方透得多，厚的地方也留一點，海和島看得見；只有蓋滿換景那一刻才全蓋住
  float land = smoothstep(0.04, 0.34, q.y) * (1.0 - uFlat); // 上半邊底下是陸地，花紋多：雲厚一點才不會看起來髒（2026-12-26）
  float alpha = clamp(dens * mix(0.50 + 0.30 * dens + land * 0.20, 1.0, full) * uCover * open, 0.0, 1.0);
  // the light of each sheet; where a sheet is thin the light comes through it
  vec3 g = vec3(m1.g, m2.g, m3.g), l = max(g, 0.62 - 0.40 * vec3(d1, d2, d3)) * vec3(1.0, 0.95, 0.91) + n * vec3(0.22, -0.21, 0.20);
  float lit = (l.x * d1 + l.y * r1 * d2 + l.z * r2 * d3 + 0.90 * r3 * full) / max(1.0 - r3 + r3 * full, 0.001);
  lit = mix(lit, 0.75 + (lit - 0.78) * 0.95, uFlat);
  // three blues of a cloud (the page's grade is already in them): shade, body, light
  vec3 col = mix(mix(vec3(0.316, 0.441, 0.580), vec3(0.609, 0.713, 0.805), smoothstep(0.12, 0.66, lit)), vec3(0.819, 0.874, 0.914), smoothstep(0.53, 1.0, lit));
  col *= mix(vec3(0.86, 0.965, 1.07), vec3(1.0), alpha); // a veil takes the blue of the air
  // their shadow on the sea is baked beside each cloud
  float under = clamp((1.0 - g.x) * on.x + (1.0 - g.y) * on.y * 0.7, 0.0, 1.0) * smoothstep(0.45, 0.2, thr + thin - 0.12) * uCover * open * (1.0 - uFlat) * 0.55;
  float a = alpha + under * (1.0 - alpha);
  if (a < 0.002) discard;
  gl_FragColor = vec4(mix(vec3(0.038, 0.085, 0.145), col, alpha / a), a);
}`;
/* 快慢：慢慢起步、慢慢停（和上一版同一條曲線）。w = 1 − 時間 */
const pace = s => { const w = 1 - s; return 1 - w * w * (2.94 - 1.94 * w); }, bez = s => ((1.66 * s - 1.92) * s + 1.26) * s;
export const filmP = t => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; bez(m) < t ? a = m : b = m; } return 2 + pace((a + b) / 2); };   /* 時間 0–1 → P 2–3 */
export const CUT = 2.44; const C0 = .36, film = c => { const part = ss(.3, .97, c); return { cover: ss(.02, .36, c) * (1 - ss(.9, 1, c)), part, fill: clamp(1 - .3 * ss(.04, .22, c) * (1 - ss(.24, .38, c)) - part), flat: 1 - ss(C0, C0 + .07, c) }; }, AT = film(C0), filmAt = P => mix(C0, 1, 1 - Math.sqrt(1 - clamp((P - CUT) / (3 - CUT))));
const T = { part: .56, zoom: [.12, .42], at: [-.033, -.114, .678, -.436, -.492, -.653], gap: [1.75, 1.6], open: .62, come: .35, leave: 2.2, rise: .85, calm: [.0092, .0082, .0071] };

export function createClouds({ renderer, still, phone }) {
  const v2 = () => new THREE.Vector2(), v4 = (...a) => new THREE.Vector4(...a), u = { uDeck: { value: null }, uCover: { value: 0 }, uPart: { value: 0 }, uZoom: { value: 0 }, uFill: { value: 0 }, uTime: { value: 0 }, uTex: { value: 1 }, uFlat: { value: 0 }, uSide: { value: 0 }, uRes: { value: v2() }, uAt: { value: [v2(), v2(), v2()] }, uGap: { value: v4(0, 0, .5, .3) }, uRest: { value: v2() }, uBank: { value: v4(-9, .7, 1.6, .3) } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 40, 24), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthTest: false, depthWrite: false })), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); mesh.frustumCulled = false; scene.add(mesh);
  let W = 1, H = 1, t0 = null; const gap = v4(0, 0, .5, .3);
  const CLOUD = new URL("../index-v4/end/clouds-v4.webp", import.meta.url).href, got = Promise.resolve(window.__EARLY__?.[CLOUD]).then(r => r?.blob()).then(b => b ? URL.createObjectURL(b) : CLOUD).catch(() => CLOUD);   /* 頁面一開始就去拿的那一份；沒有就自己拿 */
  const load = new Promise((ok, no) => got.then(at => new THREE.ImageBitmapLoader().setOptions({ imageOrientation: "flipY", colorSpaceConversion: "none", premultiplyAlpha: "none", ...(phone && { resizeWidth: 1024, resizeHeight: 512, resizeQuality: "high" }) }).load(at, img => { if (at !== CLOUD) URL.revokeObjectURL(at); const x = new THREE.Texture(img); x.flipY = false; x.format = THREE.RGBAFormat; x.internalFormat = "RGBA8"; x.colorSpace = THREE.NoColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.minFilter = THREE.LinearMipmapLinearFilter; x.anisotropy = 1; x.needsUpdate = true; u.uDeck.value = x; ok(x); }, void 0, no)));
  /* 字後面留一塊清楚的地方：box 是最新消息那組字在畫面上的位置（沒有就用正中間） */
  function fit(w, h, box) { W = w; H = h; u.uRes.value.set(w, h); const b = box || { left: w * .36, top: h * .36, right: w * .64, bottom: h * .68 }; gap.set(((b.left + b.right) / 2 - w / 2) / h, (h / 2 - (b.top + b.bottom) / 2) / h, Math.max((b.right - b.left) / 2 / h * T.gap[0], Math.min(.4, .46 * w / h)), Math.max((b.bottom - b.top) / 2 / h * T.gap[1], .21)); }
  /* 回傳蓋住多少（0 就不用畫） */
  function set(P, t, time) { t0 ??= time; const hw = W / H / 2, far = clamp(hw / .89, .5, 1), a = T.at, s = t * t * t * (10 - 15 * t + 6 * t * t); let L;
    if (P > CUT) L = { ...film(filmAt(P)), rest: 0, open: 0, bank: -9, side: .24 * hw };
    else { const come = ss(0, 1.9, P), shut = ss(0, 1, clamp((P - 2) / (CUT - .03 - 2)) ** .7); L = { cover: mix(ss(.02, .2, P), AT.cover, shut), part: mix(mix(.68, T.part, come), AT.part, shut), fill: AT.fill * ss(.25, 1, shut), rest: 1 - ss(.35, .9, shut), open: mix(T.open, -.9, shut), flat: ss(.7, 1, shut), side: 0, bank: P >= 2 ? -9 : mix(1.3 * hw + .15, -1.8 * hw - .33, (P - .1) / 1.9) }; }
    const go = far * (P > 2 ? T.leave * t * t * t * (4.433 - 6.05 * t + 2.25 * t * t) : -T.come * (2 - P)), n = still ? 0 : time - t0;
    for (let i = 0; i < 3; i++) u.uAt.value[i].set((a[i * 2] + go + n * T.calm[i] + 200) % (i > 1 ? 1.25 : 2), a[i * 2 + 1]); u.uZoom.value = P > 2 ? mix(T.zoom[1], T.rise, s) : mix(T.zoom[0], T.zoom[1], 1 - (1 - clamp(P / 2)) ** 2); u.uTime.value = n; u.uCover.value = u.uDeck.value ? L.cover : 0; u.uPart.value = L.part; u.uFill.value = L.fill; u.uFlat.value = L.flat; u.uSide.value = L.side; u.uRest.value.set(L.rest, L.open); u.uBank.value.set(L.bank, .8 * hw, 1.6, .3 * hw); u.uGap.value.set(gap.x, gap.y, 1 / gap.z, 1 / gap.w); return u.uCover.value; }
  return { load, fit, set, scene, cam, mesh, draw() { const c = renderer.autoClear, r = renderer.getRenderTarget(); u.uTex.value = (u.uDeck.value?.image.height || 1) / (r ? r.height : renderer.domElement.height); renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = c; } };
}
