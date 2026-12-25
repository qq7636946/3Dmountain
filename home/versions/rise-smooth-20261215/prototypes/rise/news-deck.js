/* 2026-12-24 客戶：「幫我找一下之前有個版本 俯視海之後>地球 中間有過度的雲，用那個版本取代現在的雲呈現方式」
   之前那個版本 ＝ 12-03～12-20 的「俯視海 → 白色雲層蓋滿 → 從中間撕開 → 地球」（finnovation-world.js 的雲層 DECK_FRAGMENT，三層真實衛星雲圖）。
   這裡把同一張雲圖、同一組顏色、同一條開合曲線接回「PARTNERSHIP → 最新消息 → 全球布局」，取代 news-clouds.js 的灰藍色雲。
   時間軸和鏡頭仍由 news-earth.js 控制。P：0 俯視海 → 2 最新消息（白雲圍在四周，文字浮在中間的海面上）→ CUT 全白（換到地球那一段）→ 3 全球布局。
   ?neCloud=h12 ＝ 前一版的雲。說明：3Dmountain-3/docs/home-clouds-1224.md。備份：_archive/backups/20261224/news-deck/ */
(() => {
  "use strict";
  const NOW = window.__NEWS_CLOUDS__, Q = new URLSearchParams(location.search);
  if (!NOW || Q.get("neCloud") === "h12" || !document.documentElement.hasAttribute("data-home12") || ["ring", "old"].includes(Q.get("neOpen"))) return;
  const clamp = v => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a + (b - a) * t,
    smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); },
    ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // the world's own
  const CUT = NOW.CUT, C0 = .36; // C0: where the older version changed from the sea to the globe, under full cloud
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let D = null;
  const tune = window.__NEWS_DECK__ = {
    part: .56,                  // news at rest: how broken the clouds are (0 closed, 1 gone)
    zoom: [.12, .42, .56],      // how far below the camera they lie: as they come in, at rest, as they close (the camera only ever rises)
    at: [-0.033, -0.114, 0.678, -0.436, -0.492, -0.653], // which part of the cloud map the three sheets read under the news
    sky: 120,                   // and over the globe: seconds of the older version's own drift
    gap: [1.75, 1.6], open: .62, // the clear water behind the words, in words' boxes, and how far it is open at rest
    map: "images/world/clouds-2k-deck.webp",
    look, get state() { return D && { ready: D.ready, own: !!D.own, pick: !!D.pick, box: D.key, uniforms: Object.fromEntries(Object.entries(D.u).map(([k, v]) => [k, v.value?.toArray?.() ?? (typeof v.value === "number" ? +v.value.toFixed(3) : v.value?.image ? v.value.image.width : v.value)])) }; },
    refit() { if (D) D.key = ""; look.cut = null; },
  };

  const VERT = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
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
  function look(P) {
    if (P > CUT) return film(filmAt(P));
    const at = look.cut ??= film(C0), come = smooth(0, 1.9, P), shut = smooth(0, 1, Math.pow(clamp((P - 2) / (CUT - .03 - 2)), .7)), z = tune.zoom, slow = 1 - Math.pow(1 - clamp(P / 2), 2);
    return {
      cover: mix(smooth(.05, .7, P), at.cover, shut), part: mix(mix(.8, tune.part, come), at.part, shut), zoom: mix(mix(z[0], z[1], slow), z[2], smooth(1.9, CUT, P)),
      fill: at.fill * smooth(.25, 1, shut), rest: 1 - smooth(.35, .9, shut), open: mix(3.1, tune.open, come) * (1 - shut) - .9 * shut, flat: smooth(.7, 1, shut),
    };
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
        uGap: { value: new T.Vector4(0, 0, .5, .3) }, uMark: { value: new T.Vector4(-9, 0, .1, .1) }, uRest: { value: new T.Vector2() } }, // colours, grade, size and softness stay the deck's own
      veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag(i > 0 && j > i ? src.slice(i + 17, j) : "vec3 fiGrade(vec3 c){return c;}"), uniforms: u, transparent: true, depthTest: false, depthWrite: false }));
    veil.frustumCulled = false;
    const d = { u, s, scene, veil, cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), ready: false, own: null, pick: null, t0: null, key: "" };
    // the older version read a picture twice as large as the one the page loads now; phones keep the small one
    if (innerWidth > 760) new T.ImageBitmapLoader().setOptions({ imageOrientation: "flipY", colorSpaceConversion: "none", premultiplyAlpha: "none" }).load(new URL(tune.map, document.baseURI).href, img => {
      const t = new T.Texture(img); t.flipY = false; t.format = T.RedFormat; t.internalFormat = "R8"; t.colorSpace = T.NoColorSpace; t.wrapS = T.RepeatWrapping; t.wrapT = T.MirroredRepeatWrapping;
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
        copy = document.querySelector("#news-earth .ne-copy"), b = copy?.getBoundingClientRect(), l = document.querySelector(".fi-brand")?.getBoundingClientRect(), range = document.createRange(),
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
    if (D.own && (first || L.cover < .02 || L.flat > .95)) D.pick = D.own; // never change the picture while it can be seen
    boxes(P);
    u.uDeck.value = D.pick || D.s.uDeck.value; u.uTime.value = (still ? 0 : time - D.t0) + (sea ? 0 : tune.sky); // the same clouds on every visit
    for (let i = 0; i < 3; i++) u.uAt.value[i].set(sea ? a[i * 2] : 0, sea ? a[i * 2 + 1] : 0);
    u.uCover.value = L.cover; u.uPart.value = L.part; u.uZoom.value = L.zoom; u.uFill.value = L.fill; u.uFlat.value = L.flat; u.uRest.value.set(L.rest, L.open);
    try {
      updateOcean();
      if (sea && earth) earth.visible = false;
      renderer.render(scene, camera);
      if (L.cover > .002) { renderer.autoClear = false; renderer.render(D.veil, D.cam); }
    } finally { renderer.autoClear = clear; if (earth) earth.visible = vis; }
  }
  // the old scrim lay over the whole frame and greyed the clouds: keep it behind the words only
  const st = document.createElement("style");
  st.textContent = "html #news-earth .ne-scrim{background:radial-gradient(ellipse 34% 36% at 50% 52%,rgba(4,12,24,.5) 0,rgba(4,12,24,.3) 50%,rgba(4,12,24,0) 100%)}";
  document.head.append(st);
  window.__NEWS_CLOUDS__ = { CUT, deck: true, look, globe, prepare, draw, release() { if (D) D.t0 = null; }, get ready() { return !!D?.ready; } };
})();
