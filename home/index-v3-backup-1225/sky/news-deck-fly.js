/* 2026-12-24 客戶：「幫我找一下之前有個版本 俯視海之後>地球 中間有過度的雲，用那個版本取代現在的雲呈現方式」
   之前那個版本 ＝ 12-03～12-20 的「俯視海 → 白色雲層蓋滿 → 從中間撕開 → 地球」（finnovation-world.js 的雲層 DECK_FRAGMENT，三層真實衛星雲圖）。
   這裡把同一張雲圖、同一組顏色、同一條開合曲線接回「PARTNERSHIP → 最新消息 → 全球布局」，取代 news-clouds.js 的灰藍色雲。
   時間軸和鏡頭仍由 news-earth.js 控制。P：0 俯視海 → 2 最新消息（白雲圍在四周，文字浮在中間的海面上）→ CUT 全白（換到地球那一段）→ 3 全球布局。
   2026-12-25 客戶：「海岸到地球的雲動態……有點由右到左，然後地球轉多一點」：雲從右邊進來往左飄，停在最新消息時也慢慢往左走，蓋滿、撕開都是同一個方向；
   地球打開時在中南半島上空，陸地由右往左轉到原本那個畫面（轉 24 度，以前 10 度），停下後還很慢地轉。這個檔只給 index-v2.html 用。?neFly=0 ＝ 以前的動法。
   ?neCloud=h12 ＝ 前一版的雲。說明：3Dmountain-3/docs/home-clouds-1224.md。備份：_archive/backups/20261224/news-deck/ */
(() => {
  "use strict";
  const NOW = window.__NEWS_CLOUDS__, Q = new URLSearchParams(location.search);
  if (!NOW || Q.get("neCloud") === "h12" || !document.documentElement.hasAttribute("data-home12") || ["ring", "old"].includes(Q.get("neOpen"))) return;
  const clamp = v => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a + (b - a) * t,
    smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); },
    ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // the world's own
  const CUT = NOW.CUT, C0 = .36; // C0: where the older version changed from the sea to the globe, under full cloud
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, FLY = !still && Q.get("neFly") !== "0", num = (k, d) => { const v = parseFloat(Q.get(k)); return Number.isFinite(v) ? v : d; };
  let D = null;
  const tune = window.__NEWS_DECK__ = {
    part: .56,                  // news at rest: how broken the clouds are (0 closed, 1 gone)
    zoom: [.12, .42, .56],      // how far below the camera they lie: as they come in, at rest, as they close (the camera only ever rises)
    at: [-0.033, -0.114, 0.678, -0.436, -0.492, -0.653], // which part of the cloud map the three sheets read under the news
    sky: 120,                   // and over the globe: seconds of the older version's own drift
    gap: [1.75, 1.6], open: .62, // the clear water behind the words, in words' boxes, and how far it is open at rest
    map: "index-v3-backup-1225/sky/clouds-v3.webp", // 2026-12-25 雲：R 濃淡、G 光（預先算好），上下左右都接得起來
    // 2026-12-25: right → left
    come: .35, leave: 2.2,      // how far the clouds travel, in heights: before the news (per unit of P), after them (per second, about); narrow screens less
    rise: .85,                  // how high the camera is when they are gone (zoom)
    calm: [.0092, .0082, .0071], // and how fast they drift at rest: far, middle, near sheet
    turn: num("neTurn", -24), from: num("neLat", -3), // how far the globe turns while it comes, in degrees (minus = the ground runs right → left), and how much further south it starts
    lag: 3.6,                   // the turn's weight: smaller = it runs on for longer
    sway: 1.8, period: 48,      // at rest: the slow living turn: on by so many degrees and back, in so many seconds (one side only: the other one takes SHANGHAI out of the frame)
    look, get state() { return D && { ready: D.ready, own: !!D.own, pick: !!D.pick, box: D.key, uniforms: Object.fromEntries(Object.entries(D.u).map(([k, v]) => [k, v.value?.toArray?.() ?? (typeof v.value === "number" ? +v.value.toFixed(3) : v.value?.image ? v.value.image.width : v.value)])) }; },
    refit() { if (D) D.key = ""; look.cut = null; },
  };

  const VERT = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  // 2026-12-25 客戶：「雲可以再絲滑寫實一點」：每層雲慢慢彎曲（在頂點上算，不花像素），滑動時形狀自己會變
  const VERTFLY = `
uniform float uZoom, uTime;
uniform vec2 uRes, uAt[3];
varying vec2 vUv, vA, vB, vC;
vec2 at(vec2 uv, float scale, vec2 off, float k, float ph) {
  vec2 q = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0), w = q * k; float t = uTime * 0.085;
  vec2 bend = vec2(sin(w.y * 3.1 + t + ph) + 0.6 * sin(w.x * 2.3 - w.y * 4.3 - t * 1.4 + ph * 2.0), sin(w.x * 2.7 - t * 0.9 + ph * 1.7) + 0.6 * sin(w.x * 4.1 + w.y * 2.9 + t * 1.2 - ph));
  return ((q + bend * 0.026) / scale + 0.5 + off) * vec2(0.5, 1.0);
}
void main() {
  vUv = uv;
  vA = at(uv, mix(2.3, 0.62, uZoom), vec2(0.0, 0.11) + uAt[0], 1.0, 0.0);
  vB = at(uv + 0.17, mix(3.3, 0.86, uZoom), vec2(0.0, 0.37) + uAt[1], 1.3, 2.1);
  vC = at(uv + 0.41, mix(1.25, 0.40, uZoom), vec2(0.0, 0.27) + uAt[2] * 1.6, 0.8, 4.4);
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
  // 2026-12-25 雲改成柔的厚薄（1 - exp），光和影子預先算在圖裡：每個像素讀 2～3 次（以前最多 5 次）
  const fragFly = grade => `
uniform sampler2D uDeck;
uniform vec3 uLight, uShade;
uniform float uCover, uPart, uZoom, uFill, uSoft, uFlat, uSide, uLit;
uniform vec2 uRes;
uniform vec4 uGap, uMark, uBank;
uniform vec2 uRest;
varying vec2 vUv, vA, vB, vC;
${grade}
// density to cover: thin parts are veils, thick parts close softly
float body(float s, float t) { float x = max(s - t, 0.0) * 3.1; return 1.0 - exp(-x * sqrt(x) * 1.25); }
void main() {
  float b = uSoft * 2.0;
  vec2 m1 = texture2D(uDeck, vA, b * 0.5).rg, m2 = texture2D(uDeck, vB, b * 0.5).rg;
  float s1 = m1.r, s2 = m2.r;
  vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  // the middle stays clear for the words: nothing more is read there
  if (uRest.x > 0.999 && min(length((q - uGap.xy) / uGap.zw), length((q - uMark.xy) / uMark.zw) + 0.12) + 0.42 <= uRest.y) { gl_FragColor = vec4(0.0); return; }
  float torn = (s1 - 0.5) * 0.34;
  // the bank comes in from the right, the near sheet first; its edge is not a line: the thin parts are not there yet
  vec3 here = smoothstep(vec3(0.0), vec3(1.0), (q.x + torn * uBank.z - uBank.x + vec3(0.0, 0.5, 1.0) * uBank.w) / uBank.y);
  vec3 late = (1.0 - here) * 0.75;
  vec3 on = smoothstep(vec3(0.0), vec3(0.3), here);
  float thr = uPart * 0.62 - uFill * 0.24; // as they close the clouds grow, they do not fog over
  // the opening starts right of the middle and reaches the right edge first; round the words it thins the clouds, it does not cut them
  vec2 k = q - vec2(uSide, 0.0); k.x *= k.x > 0.0 ? 0.6 : 1.0;
  float hole = smoothstep(uPart * 1.3 - 0.35, uPart * 1.3 + 0.18, length(k) + torn);
  float open = mix(1.0, hole, smoothstep(0.0, 0.2, uPart)), thin = 0.0;
  if (uRest.x > 0.001) {
    float e = min(length((q - uGap.xy) / uGap.zw), length((q - uMark.xy) / uMark.zw) + 0.12);
    e = smoothstep(uRest.y - 0.08, uRest.y + 0.80, e + torn * 0.8);
    open = mix(open, smoothstep(0.0, 0.45, e), uRest.x); thin = (1.0 - e) * 0.75 * uRest.x;
  }
  float d1 = body(s1, thr - 0.10 + late.x + thin) * on.x, d2 = body(s2, thr - 0.02 + late.y + thin) * on.y, d3 = 0.0;
  vec2 m3 = vec2(0.0, 1.0);
  if ((1.0 - d1) * (1.0 - d2) > 0.02) { m3 = texture2D(uDeck, vC, b * 0.5).rg; d3 = body(m3.r, thr + 0.06 + late.z + thin) * 0.75 * on.z; }
  float r1 = 1.0 - d1, r2 = r1 * (1.0 - d2), r3 = r2 * (1.0 - d3);
  float dens = mix(1.0 - r3, 1.0, uFill);
  // 2026-12-25 客戶：「雲可以帶點透明不用那麼白」：薄的地方透得多，厚的地方也留一點，海和島看得見；只有蓋滿換景那一刻才全蓋住
  float alpha = clamp(dens * mix(0.44 + 0.30 * dens, 1.0, uFill) * uCover * open, 0.0, 1.0);
  // the light of each sheet; where a sheet is thin the light comes through it
  vec3 g = mix(vec3(0.62 + 0.38 * s1, 0.62 + 0.38 * s2, 1.0), vec3(m1.g, m2.g, m3.g), uLit);
  vec3 l = mix(max(g, vec3(0.62)), g, smoothstep(vec3(0.1), vec3(0.8), vec3(d1, d2, d3)));
  l.y *= 0.93; l.z *= 0.88;
  float lit = (l.x * d1 + l.y * r1 * d2 + l.z * r2 * d3 + 0.90 * r3 * uFill) / max(1.0 - r3 + r3 * uFill, 0.001);
  lit = mix(lit, 0.72 + (lit - 0.72) * 0.60, uFlat);
  vec3 col = mix(vec3(0.308, 0.442, 0.592), vec3(0.602, 0.714, 0.814), smoothstep(0.05, 0.62, lit));
  col = mix(col, vec3(0.815, 0.875, 0.918), smoothstep(0.50, 1.0, lit));
  col *= mix(vec3(0.86, 0.965, 1.07), vec3(1.0), alpha); // a veil takes the blue of the air
  // their shadow on the sea is baked beside each cloud
  float under = clamp((1.0 - g.x) * on.x + (1.0 - g.y) * on.y * 0.7, 0.0, 1.0) * uLit * smoothstep(0.45, 0.2, thr + thin - 0.12) * uCover * open * (1.0 - uFlat) * 0.55;
  float a = alpha + under * (1.0 - alpha);
  col = mix(vec3(0.035, 0.085, 0.150), col, alpha / max(a, 0.001));
  gl_FragColor = vec4(fiGrade(col), a);
}`;
  const frag = grade => `
uniform sampler2D uDeck;
uniform vec3 uLight, uShade;
uniform float uCover, uPart, uZoom, uTime, uFill, uSoft, uFlat;
uniform vec2 uRes, uAt[3];
uniform vec4 uGap, uMark;   // behind the words, behind the logo: centre and half size, in heights from the middle of the frame
uniform vec2 uRest;         // weight of the two, how far they are still open
varying vec2 vUv;
${grade}
float sheet(vec2 uv, float scale, vec2 drift, float blur) {
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0) / scale + 0.5 + drift;
  return texture2D(uDeck, p * vec2(0.5, 1.0), blur).r;
}
void main() {
  // --- the older version's cloud deck, line for line ---
  float z = uZoom;
  float b = uSoft * 2.0;
  float s1 = sheet(vUv, mix(2.3, 0.5, z), vec2(uTime * 0.004, 0.11) + uAt[0], 1.2 + b);
  float s2 = sheet(vUv + 0.17, mix(3.3, 0.78, z), vec2(-uTime * 0.003, 0.37) + uAt[1], 0.6 + b * 0.8);
  float s3 = sheet(vUv + 0.29, mix(4.8, 1.15, z), vec2(uTime * 0.002, 0.63) + uAt[2], b * 0.6);
  float thr = uPart * 0.6, wid = 0.36 + uSoft * 0.5;
  float d1 = smoothstep(thr - 0.08, thr + wid, s1), d2 = smoothstep(thr, thr + wid, s2), d3 = smoothstep(thr + 0.06, thr + wid + 0.04, s3);
  float dens = 1.0 - (1.0 - d1) * (1.0 - d2 * 0.85) * (1.0 - d3 * 0.65);
  dens = mix(dens, 1.0, uFill);
  vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float torn = (s1 - 0.5) * 0.4;
  float hole = smoothstep(uPart * 1.3 - 0.35, uPart * 1.3 + 0.18, length(q) + torn);
  float open = mix(1.0, hole, smoothstep(0.0, 0.2, uPart));
  // --- news at rest: the same torn opening, laid round the words and the logo ---
  if (uRest.x > 0.001) {
    float e = min(length((q - uGap.xy) / uGap.zw), length((q - uMark.xy) / uMark.zw) + 0.12) + torn * 1.5 + (s2 - 0.5) * 0.5;
    open = mix(open, smoothstep(uRest.y, uRest.y + 0.95, e), uRest.x);
  }
  float alpha = clamp(dens * uCover * open, 0.0, 1.0);
  float lightness = mix(0.58 + 0.42 * clamp(s1 * 0.55 + s3 * 0.45, 0.0, 1.0), 0.78, uFlat);
  vec3 col = mix(uShade, uLight, lightness);
  col = mix(col, uLight, 0.3 * vUv.y);
  gl_FragColor = vec4(fiGrade(col), alpha);
}`;

  // every value the picture needs, from P alone, so the way back is the same film
  function film(c) { // the older version's own curves
    const part = smooth(.3, .97, c);
    return { cover: smooth(.02, .36, c) * (1 - smooth(.9, 1, c)), part, zoom: smooth(.3, 1, c), fill: clamp(1 - .3 * smooth(.04, .22, c) * (1 - smooth(.24, .38, c)) - part), rest: 0, open: 0, flat: 1 - smooth(C0, C0 + .07, c) };
  }
  // news-earth.js runs P fast at first and slowly at the end; the clouds open at an even pace
  const filmAt = P => mix(C0, 1, 1 - Math.sqrt(1 - clamp((P - CUT) / (3 - CUT))));
  // 2 → 3 in even time (0..1): the page's zoom curve read backwards
  function clock(P) { const y = 3 - P; let a = 0, b = 1; for (let i = 0; i < 18; i++) { const w = (a + b) / 2; w * w * (2.94 - 1.94 * w) < y ? a = w : b = w; } const v = 1 - (a + b) / 2; return ((1.66 * v - 1.92) * v + 1.26) * v; }
  const F = { cover: 0, part: 0, zoom: 0, fill: 0, rest: 0, open: 0, flat: 0, go: 0, bank: -9, side: 0 };
  function fly(P) {
    const z = tune.zoom, hw = innerWidth / innerHeight / 2, far = Math.max(.5, Math.min(1, hw / .89)), e = P > 2 ? clock(P) : 0, s = e * e * e * (10 - 15 * e + 6 * e * e);
    F.go = far * (P > 2 ? tune.leave * e * e * e * (4.433 - 6.05 * e + 2.25 * e * e) : -tune.come * (2 - P));
    F.zoom = P > 2 ? mix(z[1], tune.rise, s) : mix(z[0], z[1], 1 - Math.pow(1 - clamp(P / 2), 2));
    if (P > CUT) {
      const c = filmAt(P), part = smooth(.3, .97, c);
      F.cover = smooth(.02, .36, c) * (1 - smooth(.9, 1, c)); F.part = part; F.fill = clamp(1 - .3 * smooth(.04, .22, c) * (1 - smooth(.24, .38, c)) - part);
      F.rest = F.open = 0; F.flat = 1 - smooth(C0, C0 + .07, c); F.bank = -9; F.side = .24 * hw;
    } else {
      const at = look.cut ??= film(C0), come = smooth(0, 1.9, P), shut = smooth(0, 1, Math.pow(clamp((P - 2) / (CUT - .03 - 2)), .7));
      F.cover = mix(smooth(.02, .2, P), at.cover, shut); F.part = mix(mix(.68, tune.part, come), at.part, shut); F.fill = at.fill * smooth(.25, 1, shut);
      F.rest = 1 - smooth(.35, .9, shut); F.open = mix(tune.open, -.9, shut); F.flat = smooth(.7, 1, shut); F.side = 0;
      F.bank = P >= 2 ? -9 : mix(1.3 * hw + .15, -1.8 * hw - .33, (P - .1) / 1.9); // out at the right, then all in: its torn edge reaches .32 to either side on any screen
    }
    return F;
  }
  function look(P) {
    if (FLY) return fly(P);
    if (P > CUT) return film(filmAt(P));
    const at = look.cut ??= film(C0), come = smooth(0, 1.9, P), shut = smooth(0, 1, Math.pow(clamp((P - 2) / (CUT - .03 - 2)), .7)), z = tune.zoom, slow = 1 - Math.pow(1 - clamp(P / 2), 2);
    return {
      cover: mix(smooth(.05, .7, P), at.cover, shut), part: mix(mix(.8, tune.part, come), at.part, shut), zoom: mix(mix(z[0], z[1], slow), z[2], smooth(1.9, CUT, P)),
      fill: at.fill * smooth(.25, 1, shut), rest: 1 - smooth(.35, .9, shut), open: mix(3.1, tune.open, come) * (1 - shut) - .9 * shut, flat: smooth(.7, 1, shut),
    };
  }
  // the globe rises and turns by the clouds' own clock. The turn has weight (it follows, critically damped): it runs on after the rise,
  // comes to rest by itself and passes into the living turn; turned round halfway it changes its mind softly
  const S = e => e * e * e * (10 - 15 * e + 6 * e * e), S0 = S(clock(CUT)), turn = { x: 1, v: 0 }, sway = { x: 0, v: 0 }, G = { R: 0, cx: 0, cy: 0, lon: 0, lat: 0, k: 0 };
  let last = 0, beat = 0;
  function pull(s, goal, w, dt) { const e = Math.exp(-w * dt), d = s.x - goal, j = (s.v + w * d) * dt; s.x = goal + (d + j) * e; s.v = (s.v - w * j) * e; }
  function pass() { const now = document.timeline?.currentTime ?? performance.now(), dt = Math.max(0, now - last) / 1e3; last = now; return dt; }
  function pose(base, r, W, H) {
    const up = W < H;
    G.R = base.R * mix(up ? 1.28 : 1.3043, 1, r); G.cx = mix(W * (up ? .66 : .74), base.cx, r); G.cy = mix(H * (up ? 1.42 : 1.56), base.cy, r);
    G.lon = base.lon + tune.turn * turn.x + sway.x; G.lat = base.lat + tune.from * turn.x;
    return G;
  }
  function globeFly(base, P, W, H) {
    const e = clock(P), dt = pass();
    pull(turn, 1 - smooth(.1, 1, e), tune.lag, dt); pull(sway, 0, 2, dt); beat = 0;
    return pose(base, (S(e) - S0) / (1 - S0), W, H);
  }
  function below(k = 1) { turn.x = k; turn.v = sway.x = sway.v = beat = 0; } // the sea is on: the globe waits at its start (0: the page came to the globe another way)
  // after the arrival. near: 1 while the page stands at the globe, 0 once it has gone on (the world then turns the globe with the scroll)
  function live(base, near, W, H) {
    const dt = pass();
    beat = near > 0 ? (beat + Math.min(dt, .1)) % tune.period : 0;
    pull(turn, 0, tune.lag, dt); pull(sway, near > 0 ? -Math.sign(tune.turn) * near * tune.sway * (.5 - .5 * Math.cos(2 * Math.PI * beat / tune.period)) : 0, 2, dt);
    return pose(base, 1, W, H);
  }

  // the globe while the clouds open, framed as in the older version (finnovation-world.js frameEarth)
  function globe(base, P, W, H) {
    const r = ease(smooth(.3, 1, filmAt(P))), up = W < H; // r = 1: the globe's own stop (base)
    return { R: base.R * mix(up ? 1.28 : 1.3043, 1, r), cx: mix(W * (up ? .66 : .74), base.cx, r), cy: mix(H * (up ? 1.42 : 1.56), base.cy, r), lon: base.lon + mix(10, 0, r), lat: base.lat + mix(-14, 0, r), k: 0 };
  }

  function make(T, renderer, scene) {
    const deck = scene.children.find(o => o.material?.uniforms?.uCover && o.material.uniforms.uDeck); if (!deck) return null;
    const s = deck.material.uniforms, src = deck.material.fragmentShader, i = src.indexOf("varying vec2 vUv;"), j = src.indexOf("float sheet("),
      u = { ...s, uDeck: { value: s.uDeck.value }, uCover: { value: 0 }, uPart: { value: 0 }, uZoom: { value: 0 }, uFill: { value: 0 }, uTime: { value: 0 }, uFlat: { value: 0 }, uAt: { value: [0, 1, 2].map(() => new T.Vector2()) },
        uGap: { value: new T.Vector4(0, 0, .5, .3) }, uMark: { value: new T.Vector4(-9, 0, .1, .1) }, uRest: { value: new T.Vector2() }, uBank: { value: new T.Vector4(-9, .7, 1.6, .3) }, uSide: { value: 0 }, uLit: { value: 0 } }, // colours, grade, size and softness stay the deck's own
      veil = new T.Mesh(FLY ? new T.PlaneGeometry(2, 2, 40, 24) : new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: FLY ? VERTFLY : VERT, fragmentShader: (FLY ? fragFly : frag)(i > 0 && j > i ? src.slice(i + 17, j) : "vec3 fiGrade(vec3 c){return c;}"), uniforms: u, transparent: true, depthTest: false, depthWrite: false }));
    veil.frustumCulled = false;
    const d = { u, s, scene, veil, cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), ready: false, own: null, pick: null, t0: null, key: "" };
    // the older version read a picture twice as large as the one the page loads now; phones keep the small one
    new T.ImageBitmapLoader().setOptions({ imageOrientation: "flipY", colorSpaceConversion: "none", premultiplyAlpha: "none", ...(innerWidth > 760 ? {} : { resizeWidth: 1024, resizeHeight: 512, resizeQuality: "high" }) }).load(new URL(tune.map, document.baseURI).href, img => {
      const t = new T.Texture(img); t.flipY = false; t.format = T.RGFormat; t.internalFormat = "RG8"; t.colorSpace = T.NoColorSpace; t.wrapS = T.RepeatWrapping; t.wrapT = T.RepeatWrapping;
      t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = s.uDeck.value?.anisotropy || 4; t.needsUpdate = true;
      renderer.initTexture(t); d.own = t;
    }, undefined, () => { });
    const done = () => { d.ready = true; };
    try { (renderer.compileAsync ? renderer.compileAsync(veil, d.cam) : Promise.resolve(renderer.compile(veil, d.cam))).then(done, done); } catch { done(); }
    return d;
  }
  // compile in the background; `now`: it is needed in this frame
  function prepare(T, renderer, now, scene) {
    if (scene && D?.scene !== scene) D = make(T, renderer, scene);
    return !!D && (D.ready || !!now);
  }
  // where the words and the logo are, in the shader's own measure (heights from the middle of the frame):
  // read as the film starts, once more when the words stand, and after a change of the window's size
  function boxes(P) {
    const W = innerWidth, H = innerHeight, k = W + "x" + H + (P === 2 ? " words" : ""), g = D.u.uGap.value, m = D.u.uMark.value;
    if (D.key !== k && !(P !== 2 && D.key === k + " words")) {
      const put = (r, gx, gy) => [((r[0] + r[2]) / 2 - W / 2) / H, (H / 2 - (r[1] + r[3]) / 2) / H, (r[2] - r[0]) / 2 / H * gx, (r[3] - r[1]) / 2 / H * gy],
        copy = document.querySelector("#news-earth .ne-copy"), b = copy?.getBoundingClientRect(), l = document.querySelector(".fi-brand, .cm-brand")?.getBoundingClientRect(), range = document.createRange(),
        lines = b?.width > 1 ? [...copy.querySelectorAll(".ne-l>span")].map(e => { range.selectNodeContents(e); return range.getBoundingClientRect(); }).filter(r => r.width > 1) : [];
      const t = put(lines.length ? [Math.min(...lines.map(r => r.left)), b.top, Math.max(...lines.map(r => r.right)), b.bottom] : [W * .36, H * .38, W * .64, H * .66], ...tune.gap);
      t[2] = Math.max(t[2], Math.min(.4, .46 * W / H)); t[3] = Math.max(t[3], .21); // large screens: as much clear water as on a small one
      if (l?.width) m.fromArray(put([l.left, l.top, l.right, l.bottom], 1.9, 3));
      D.gap = t; if (!D.key) g.fromArray(t); D.key = k;
    }
    if (D.gap) for (let i = 0; i < 4; i++) g.setComponent(i, g.getComponent(i) + (D.gap[i] - g.getComponent(i)) * .1);
  }
  function draw(T, renderer, scene, camera, earth, time, P, updateOcean) {
    const u = D.u, L = look(P), sea = P <= CUT, first = D.t0 === null, vis = !!earth?.visible, clear = renderer.autoClear, a = tune.at;
    if (first) D.t0 = time;
    // 2026-12-25 直接跳到這裡時，新的雲圖還在路上：先不畫雲，圖到了再淡入（等不到 2.5 秒就先用小圖）
    if (first) { D.fade = 1; D.old = false; }
    if (D.own && !D.pick && !D.old) { D.pick = D.own; D.fade = first || L.cover < .02 || L.flat > .95 ? 1 : 0; D.seen = time; }
    if (D.own && (first || L.cover < .02 || L.flat > .95)) D.pick = D.own; // never change the picture while it can be seen
    if (!D.pick && (time - D.t0 > 2.5 || P > 2.02)) D.old = true;
    if (D.fade < 1) D.fade = L.flat > .3 ? 1 : clamp((time - D.seen) / .9);
    const there = D.pick || D.old ? D.fade * D.fade * (3 - 2 * D.fade) : 0;
    boxes(P);
    u.uDeck.value = D.pick || D.s.uDeck.value; u.uTime.value = (still ? 0 : time - D.t0) + (sea || FLY ? 0 : tune.sky); u.uLit.value = D.pick ? 1 : 0; // the same clouds on every visit
    if (FLY) for (let i = 0; i < 3; i++) u.uAt.value[i].set((a[i * 2] + L.go + (time - D.t0) * tune.calm[i] + 200) % 2, a[i * 2 + 1]);
    else for (let i = 0; i < 3; i++) u.uAt.value[i].set(sea ? a[i * 2] : 0, sea ? a[i * 2 + 1] : 0);
    if (FLY) { const hw = innerWidth / innerHeight / 2; u.uBank.value.set(L.bank, .8 * hw, 1.6, .3 * hw); u.uSide.value = L.side; }
    u.uCover.value = FLY ? L.cover * there : L.cover; u.uPart.value = L.part; u.uZoom.value = L.zoom; u.uFill.value = L.fill; u.uFlat.value = L.flat; u.uRest.value.set(L.rest, L.open);
    try {
      updateOcean();
      if (sea && earth) earth.visible = false;
      renderer.render(scene, camera);
      if (u.uCover.value > .002) { renderer.autoClear = false; renderer.render(D.veil, D.cam); }
    } finally { renderer.autoClear = clear; if (earth) earth.visible = vis; }
  }
  // the old scrim lay over the whole frame and greyed the clouds: keep it behind the words only
  const st = document.createElement("style");
  st.textContent = "html #news-earth .ne-scrim{background:radial-gradient(ellipse 34% 36% at 50% 52%,rgba(4,12,24,.5) 0,rgba(4,12,24,.3) 50%,rgba(4,12,24,0) 100%)}";
  document.head.append(st);
  window.__NEWS_CLOUDS__ = { CUT, deck: true, look, globe: FLY ? globeFly : globe, ...(FLY && { below, live }), prepare, draw, release() { if (D) D.t0 = null; }, get ready() { return !!D?.ready; } };
  if (FLY) Object.defineProperty(window.__NEWS_CLOUDS__, "calm", { get: () => Math.abs(turn.x * tune.turn) < .005 && Math.abs(sway.x) < .005 }); // the globe stands where the world itself puts it
})();
