/* RISE END · team G (2026-12-03). The Earth from 地球/ (Sketchfab "Earth" by savounited, CC BY 4.0) for the world module's planet slot
   (prototypes/index1-5-flow/js/finnovation-world.js, buildEarth). Brief: docs/rise-end/BRIEF-20261203.md §Contract; report: docs/rise-end/G.md.

   createEarthModel({ THREE, renderer, uniforms, quality, look }) → Promise<{ object, ownHalo, compile, dispose, info } | null>
     uniforms : the OLD globe's ShaderMaterial.uniforms. Every uniform the old EARTH_FRAGMENT reads is shared BY REFERENCE (the same { value }
                objects), so the world's per-frame writes (uSun, uSunEnergy, uTime, uDim, uScrim, uRes, uGrade, uCloudAmount, uClouds, the
                palette uOcean … uRim that WORLD_SCENE_DAYLIGHT tints) move this planet with no extra calls.
     quality  : 'high' (the model's mesh subdivided once: 63.5k triangles, a rounder limb; 2048 maps) | 'medium' (the model's 15.9k triangles,
                2048 maps) | 'low' | 'phone' (15.9k triangles, 1024 maps).
     look     : 'natural' (default since the client's 12-03 「地球要用有彩色的」: the model's own colours) | 'graded' (?earthLook=graded: picture 1's slate palette).
                Both keep the world's clouds, terminator, limb, grade, scrim and dim exactly as the old globe draws them.
   object  : one THREE.Mesh at the origin, radius 1, north +Y, in the old SphereGeometry globe's frame (u = (lon + 180) / 360, v = lat / 180 + .5;
             direction (cos lat cos lon, sin lat, −cos lat sin lon), the pins' own formula), renderOrder 1 like the old globe.
   ownHalo : false — the old halo (and its strength choreography) stays.
   Resolves null on any failure or after 25 s: the old globe then stays.

   What is drawn
   · Geometry: the model's own triangles and UVs (earth-geo.bin, re-packed by tools/bake-earth.cjs). Positions are rebuilt from the UVs on the
     unit sphere: the glTF mesh is a sphere stretched 1 % along its axis, which would put texels up to .18° (≈ 3.5 px at the planet's framing)
     off the old globe's grid and the pins.
   · GRADED: tex/earth-tone-*.webp, one grey channel baked from the model's colour map into the old globe's tone convention (water .08–.18,
     land .36–.86, ice .88–1), read through the world's palette uniforms exactly as the old EARTH_FRAGMENT reads its tone map.
   · NATURAL: tex/earth-color-*.webp (KTX2 ETC1S on phones when the GPU has a compressed format; ?earthFmt=webp|ktx2).
   · Both: the world's clouds (uClouds) with their shadow, the old soft terminator and limb, plus a soft sun sheen on the water only (GLINT).

   Switches (read here, so they work on any page that mounts the world): ?earthModel=0 → null (the old globe), ?earthLook=graded|natural,
   ?earthQ=high|medium|low|phone, ?earthGlint=<0..1> (0 = off), ?earthFmt=webp|ktx2,
   ?earthRoi=1 (graded only, opt-in): inside lon 40–180 / lat −50–62 the old globe's 4× sharper Asia tone picture (images/world/earth-asia.jpg,
   the old map: its credit then stays) over the model's own map — for a close planet that keeps the old coasts.

   ?earthGen=0: without the generated East Asia surface (GEN below; natural look only).
   ?earthTone=<0..1> (OFF by default, opt-in): the colours of our own top-down valley (TONE below; natural look only).
   ?earthRelief=<0..3> (OFF by default, opt-in, 1 = as tried): light and shade of the relief inside the generated region (RELIEF below).
   2026-12-03 night, client: 「好醜 回到原本那個好了」 → both off; the planet is the generated surface as it was (g3-gen1).
   Then 「你給我貼圖 我來改一下 然後給他一點起伏」 → relief back ON, colours untouched (tone stays off); the client repainted the
   generated picture themselves (「調好了幫我壓成webp上傳」: docs/rise-end/earth-gen/edit/earth-gen-eastasia-2048-client.png → tex WebPs) and
   asked 「起伏小一點」 → relief 0.3, then 「起伏0.1」 → 0.1.

   CREDIT (CC BY 4.0, required wherever it is shown): EARTH_CREDIT below. */
import { GRADE_GLSL } from '../../../js/finnovation-grade.js?v=eb26a41a84';

export const EARTH_CREDIT = Object.freeze({
  title: 'Earth', author: 'savounited', authorUrl: 'https://sketchfab.com/savounited',
  source: 'https://sketchfab.com/3d-models/earth-d92f80d62d0641969d120d6947db5601',
  license: 'CC BY 4.0', licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
  text: 'This work is based on "Earth" (https://sketchfab.com/3d-models/earth-d92f80d62d0641969d120d6947db5601) by savounited (https://sketchfab.com/savounited) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)'
});

const VER = 'g9-relief01';
/* GEN (2026-12-03, client: 「地球圖片解析度不行幫我用生成這風格，然後使用Webp的比較小的檔案」 + two reference pictures: lush green relief, turquoise
   shallows): the region the 全球布局 framing shows, lon 85–155 / lat −20–50, repainted by an image model (Gemini) over the model's own map at
   about 5× its texel density, in the references' look; feathered into the model's map at its edge. North-up WebP (row 0 = lat 50), so the
   shader flips v. Natural look only; ?earthGen=0 = the model's map alone. Source + steps: docs/rise-end/earth-gen/README.md */
const GEN = { file: 'tex/i4p1204d-earth-gen-eastasia', lon: [85, 155], lat: [-20, 50], feather: .05 };
/* TONE (2026-12-03, client: 「照這色系」 + a screenshot of our own top-down valley, WHERE VALUE CONNECTS): one 32³ colour lookup
   (tex/earth-tone-lut.png, 1024×32, x = b·32 + r, y = g) over the whole natural surface, model map and generated region alike, so the
   sea stays one slate across the region's edge. Land → the valley's sage greens, grey-blue shadows, warm grey rock; snow stays white;
   sea → slate, shallows a little lighter. Baked by tools/build-tone-lut.py from docs/rise-end/earth-gen/08-ref-topdown.jpg.
   RELIEF (same day, 「讓他更有立體感一點」, then 「好，下載」): real elevation over the generated region, NOAA NCEI DEM Global Mosaic
   (ETOPO 2022 based, public domain), land only, 8-bit compressed (tools/build-gen-height.py --dem; source kept in
   _archive/sources/earth-dem/) → normals from three taps, lit by a fixed north-west light (where the cloud shadows already say the light
   comes from), only on the day side. Inside the generated region only. (The first pass read the height from the picture itself; its
   files are in _archive/backups/earth-relief-20261203/tex-pic/.) */
const TONE = { file: 'tex/i4p1204d-earth-tone-lut.png', mix: 0 };   /* default off (client rejected it); ?earthTone=1 */
const RELIEF = { file: 'tex/i4p1204d-earth-gen-eastasia-h', strength: .1, k: 18 };   /* 「起伏0.1」 (samples 0.3 / 0.5 / 0.8 in docs/rise-end/earth-gen/12-*); ?earthRelief=0 off */   /* k: normal tilt per unit of height per 2048-px texel */
const file = name => new URL(name + '?v=' + VER, import.meta.url).href;
const GLINT = .08;   /* default sheen strength on the water (×uSunEnergy) */

const VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec3 vEastW;
void main() {
  vUv = uv;
  vec3 east = vec3(position.z, 0.0, -position.x);   // d(position)/d(lon) on the unit sphere (zero at the poles)
  vEastW = mat3(modelMatrix) * (dot(east, east) > 1e-10 ? normalize(east) : vec3(1.0, 0.0, 0.0));
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * position);   // a unit sphere: the normal is the position
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

/* The old EARTH_FRAGMENT's light, clouds, limb, grade, scrim and dim, line for line; only the surface source differs. */
const FRAGMENT = /* glsl */ `
uniform sampler2D uEarthMap, uClouds;
#ifdef EARTH_ROI
uniform sampler2D uRoi;
uniform vec4 uRoiRect;
#endif
#ifdef EARTH_GEN
uniform sampler2D uGen;
uniform vec4 uGenRect;
uniform float uGenFeather;
#endif
#ifdef EARTH_TONE
uniform sampler2D uTone;
uniform float uToneMix;
vec3 earthTone(vec3 c) {   // 32³ lookup: blue picks two slices, red/green bilinear inside each
  c = clamp(c, 0.0, 1.0);
  float bs = c.b * 31.0, b0 = floor(bs), b1 = min(b0 + 1.0, 31.0);
  vec2 rg = vec2((c.r * 31.0 + 0.5) / 1024.0, (c.g * 31.0 + 0.5) / 32.0);
  return mix(texture2D(uTone, vec2(rg.x + b0 / 32.0, rg.y)).rgb, texture2D(uTone, vec2(rg.x + b1 / 32.0, rg.y)).rgb, bs - b0);
}
#endif
#ifdef EARTH_RELIEF
uniform sampler2D uGenH;
uniform float uRelief, uReliefK;
uniform vec2 uGenTexel;
#endif
uniform vec3 uOcean, uOceanHi, uLand, uLandHi, uIce, uCloud, uRim, uSun;
uniform float uTime, uDim, uCloudAmount, uScrim, uSunEnergy, uCloudsLive, uGlint;
uniform vec2 uRes;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vPosW;
varying vec3 vEastW;
${GRADE_GLSL}
void main() {
#ifdef EARTH_NATURAL
  vec3 col = texture2D(uEarthMap, vUv).rgb;
#ifdef EARTH_GEN
  // GEN: the generated East Asia surface inside its rectangle, feathered into the model's map
  vec2 guv = (vUv - uGenRect.xy) / (uGenRect.zw - uGenRect.xy);
  float gedge = min(min(guv.x, 1.0 - guv.x), min(guv.y, 1.0 - guv.y));
  float inGen = smoothstep(0.0, uGenFeather, gedge);
  vec2 huv = vec2(clamp(guv.x, 0.0, 1.0), 1.0 - clamp(guv.y, 0.0, 1.0));
  if (inGen > 0.0) col = mix(col, texture2D(uGen, huv).rgb, inGen);
#endif
  float mx = max(col.r, max(col.g, col.b));
  float water = smoothstep(0.0, 0.06, col.b - max(col.r, col.g)) * smoothstep(0.2, 0.35, (mx - min(col.r, min(col.g, col.b))) / max(mx, 0.001));
#ifdef EARTH_TONE
  col = mix(col, earthTone(col), uToneMix);
#endif
#if defined(EARTH_GEN) && defined(EARTH_RELIEF)
  // RELIEF: the region's height → a tilted normal, lit from the north-west (alt. ≈ 33°) against the smooth sphere's own normal
  if (inGen > 0.0) {
    float h0 = texture2D(uGenH, huv).r;
    float hE = texture2D(uGenH, huv + vec2(uGenTexel.x, 0.0)).r;
    float hN = texture2D(uGenH, huv - vec2(0.0, uGenTexel.y)).r;   // row 0 is the north edge
    vec3 N0 = normalize(vNormalW);
    vec3 E = normalize(vEastW - N0 * dot(vEastW, N0)), Nn = cross(N0, E);
    vec3 Np = normalize(N0 - uReliefK * ((hE - h0) * E + (hN - h0) * Nn));
    vec3 Lr = normalize(-0.6 * E + 0.6 * Nn + 0.55 * N0);
    float relief = clamp(dot(Np, Lr) / dot(N0, Lr), 0.35, 1.7);
    float day = smoothstep(-0.1, 0.3, dot(N0, uSun));
    col *= mix(1.0, relief, 0.8 * min(uRelief, 1.0) * inGen * day);
    if (uRelief > 1.0) col *= mix(1.0, relief, 0.5 * (uRelief - 1.0) * inGen * day);
  }
#endif
#else
  float t = texture2D(uEarthMap, vUv).r;
#ifdef EARTH_ROI
  // ?earthRoi=1: the old globe's full-resolution Asia tone (images/world/earth-asia.jpg) inside its region, feathered as the old shader does
  vec2 ruv = (vUv - uRoiRect.xy) / (uRoiRect.zw - uRoiRect.xy);
  float redge = min(min(ruv.x, 1.0 - ruv.x), min(ruv.y, 1.0 - ruv.y));
  float inRoi = smoothstep(0.0, 0.025, redge);
  if (inRoi > 0.0) t = mix(t, texture2D(uRoi, clamp(ruv, 0.0, 1.0)).r, inRoi);
#endif
  // COAST: the old map's line (.2–.33) where it is small on screen; drawn up close (the model's map has a quarter of the old Asia map's
  // texels) it closes to about one pixel around the mid-tone .265 instead of a soft 4–6 px band
  float cw = clamp(fwidth(t) * 0.9, 0.006, 0.065);
  float water = 1.0 - smoothstep(0.265 - cw, 0.265 + cw, t);
  // the sea: the palette's ocean, flat. The model's open sea is one flat colour (no sea-floor relief like the old map's), and any ramp
  // toward uOceanHi would light up the coast's in-between values as a pale fringe around every island (tried: lab shots G-wip-*)
  vec3 sea = uOcean;
  vec3 land = mix(uLand, uLandHi, smoothstep(0.42, 0.82, t));
  land = mix(land, uIce, smoothstep(0.86, 0.96, t));
  vec3 col = mix(land, sea, water);
#endif
  vec2 cuv = vUv + vec2(uTime * 0.0011, 0.0);
  float cloud = texture2D(uClouds, cuv).r * uCloudsLive * uCloudAmount;
  float shade = texture2D(uClouds, cuv + vec2(0.0022, -0.0016)).r * uCloudsLive * uCloudAmount;
  col *= 1.0 - shade * 0.28;
  col = mix(col, uCloud, cloud * 0.86);
  vec3 N = normalize(vNormalW), V = normalize(cameraPosition - vPosW);
  float sunDot = dot(N, uSun);
  float lit = smoothstep(-0.45, 0.75, sunDot) * 0.72 * uSunEnergy + mix(0.24, 0.34, uSunEnergy);
  col *= lit;
  // GLINT: a broad, soft sheen of the sun on open water (none under cloud, none on the night side)
  float sheen = pow(max(dot(N, normalize(uSun + V)), 0.0), 10.0) * smoothstep(-0.05, 0.35, sunDot);
  col += mix(uOceanHi, uRim, 0.6) * sheen * water * (1.0 - cloud) * uGlint * uSunEnergy;
  float facing = max(dot(N, V), 0.0);
  col = mix(col, uRim, pow(1.0 - facing, 2.6) * mix(0.24, 0.62, uSunEnergy));
  col = fiGrade(col);
  col *= 1.0 - uScrim * (1.0 - smoothstep(0.0, 0.62, gl_FragCoord.y / uRes.y));
  col *= 1.0 - uDim;
  gl_FragColor = vec4(col, 1.0);
}
`;

/* earth-geo.bin: "EGO1", n, m, 0 | n × (u, v) uint16 unorm | m × uint16 indices */
function parseGeometry(buffer) {
  const head = new DataView(buffer, 0, 16);
  if (String.fromCharCode(head.getUint8(0), head.getUint8(1), head.getUint8(2), head.getUint8(3)) !== 'EGO1') throw new Error('i4p1204d-earth-geo.bin: bad header');
  const n = head.getUint32(4, true), m = head.getUint32(8, true);
  const uv16 = new Uint16Array(buffer, 16, n * 2), index = new Uint16Array(buffer, 16 + n * 4, m);
  const uv = new Float32Array(n * 2);
  for (let i = 0; i < n * 2; i++) uv[i] = uv16[i] / 65535;
  return { uv, index: Array.from(index) };
}
/* Once more: each triangle into four at its edges' UV midpoints (positions follow from UV, so the new points lie on the sphere). */
function subdivide({ uv, index }) {
  const out = Array.from(uv), tris = [], mids = new Map();
  const mid = (a, b) => {
    const k = a < b ? a * 65536 + b : b * 65536 + a;
    let v = mids.get(k);
    if (v === undefined) { v = out.length / 2; out.push((uv[a * 2] + uv[b * 2]) / 2, (uv[a * 2 + 1] + uv[b * 2 + 1]) / 2); mids.set(k, v); }
    return v;
  };
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2], ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    tris.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  return { uv: new Float32Array(out), index: tris };
}
function makeGeometry(THREE, { uv, index }) {
  const n = uv.length / 2, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const lon = uv[i * 2] * 2 * Math.PI - Math.PI, lat = (uv[i * 2 + 1] - .5) * Math.PI, c = Math.cos(lat);
    pos[i * 3] = c * Math.cos(lon); pos[i * 3 + 1] = Math.sin(lat); pos[i * 3 + 2] = -c * Math.sin(lon);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(index, 1) : new THREE.Uint16BufferAttribute(index, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1));
  return g;
}

async function fetchOk(url, signal) { const r = await fetch(url, { signal }); if (!r.ok) throw new Error(url + ': ' + r.status); return r; }
/* decoded off the main thread; stored orientation (the glTF's: south first) → flipY false, like the glTF */
async function loadPicture(url, signal) {
  const blob = await (await fetchOk(url, signal)).blob();
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { /* the element below */ }
  }
  const img = new Image(), src = URL.createObjectURL(blob);
  try { img.src = src; await img.decode(); return img; } finally { setTimeout(() => URL.revokeObjectURL(src), 0); }
}
let ktx2Shared = null;
function ktx2Loader(renderer) {
  ktx2Shared ||= import('three/addons/loaders/KTX2Loader.js').then(({ KTX2Loader }) => {
    const loader = new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/').setWorkerLimit(1).detectSupport(renderer);
    const c = loader.workerConfig || {};
    if (!(c.astcSupported || c.bptcSupported || c.etc2Supported)) throw new Error('no ASTC / BC7 / ETC2');
    return loader;
  });
  return ktx2Shared;
}

export async function createEarthModel({ THREE, renderer, uniforms, quality = 'high', look = 'graded' } = {}) {
  let q;
  try { q = new URLSearchParams(location.search); } catch { q = new URLSearchParams(); }
  if (q.get('earthModel') === '0' || !THREE || !renderer || !uniforms) return null;
  /* 2026-12-03 client: 「地球要用有彩色的」 → the model's own colours by default (whatever the caller asks); ?earthLook=graded = the slate look of picture 1 */
  look = /^(graded|natural)$/.test(q.get('earthLook') || '') ? q.get('earthLook') : 'natural';
  quality = /^(high|medium|low|phone)$/.test(q.get('earthQ') || '') ? q.get('earthQ') : /^(high|medium|low|phone)$/.test(quality) ? quality : 'high';
  const glint = Number.isFinite(parseFloat(q.get('earthGlint'))) ? Math.min(1, Math.max(0, parseFloat(q.get('earthGlint')))) : GLINT;
  const size = quality === 'high' || quality === 'medium' ? 2048 : 1024;
  const fmt = q.get('earthFmt');
  const wantRoi = look === 'graded' && q.get('earthRoi') === '1' && !!uniforms.uRoiRect;
  const wantKtx2 = look === 'natural' && fmt !== 'webp' && (fmt === 'ktx2' || quality === 'phone');
  const abort = typeof AbortController === 'function' ? new AbortController() : null;
  const made = [];   /* everything to free if we give up */
  let timer = 0;
  const work = (async () => {
    const t0 = performance.now();
    const geoP = fetchOk(file('i4p1204d-earth-geo.bin'), abort?.signal).then(r => r.arrayBuffer());
    let map = null, mapFile = '';
    if (wantKtx2) {
      try {
        mapFile = `tex/i4p1204d-earth-color-${size}-e.ktx2`;
        map = await (await ktx2Loader(renderer)).loadAsync(file(mapFile));
        map.generateMipmaps = false;
      } catch (error) { map = null; console.warn('Earth model: KTX2 unavailable, WebP instead', error?.message || error); }
    }
    if (!map) {
      mapFile = look === 'natural' ? `tex/i4p1204d-earth-color-${size}.webp` : `tex/i4p1204d-earth-tone-${size}.webp`;
      const picture = await loadPicture(file(mapFile), abort?.signal);
      map = new THREE.Texture(picture);
      if (look === 'graded') { map.format = THREE.RedFormat; map.internalFormat = 'R8'; }
      map.generateMipmaps = true;
    }
    made.push(map);
    map.flipY = false;
    map.colorSpace = THREE.NoColorSpace;   /* the world's shaders work in sRGB values as written */
    map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.ClampToEdgeWrapping;
    map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter;
    map.anisotropy = Math.min(quality === 'phone' || quality === 'low' ? 4 : 8, renderer.capabilities?.getMaxAnisotropy?.() || 4);
    map.needsUpdate = true;
    /* GEN: the generated East Asia surface (natural look; 2048 px, 1024 on phone / low) */
    let gen = null, genFile = '';
    if (look === 'natural' && q.get('earthGen') !== '0') {
      try {
        genFile = `${GEN.file}-${quality === 'phone' || quality === 'low' ? 1024 : 2048}.webp`;
        gen = new THREE.Texture(await loadPicture(file(genFile), abort?.signal));
        gen.flipY = false; gen.colorSpace = THREE.NoColorSpace;
        gen.wrapS = gen.wrapT = THREE.ClampToEdgeWrapping;
        gen.generateMipmaps = true; gen.minFilter = THREE.LinearMipmapLinearFilter; gen.magFilter = THREE.LinearFilter;
        gen.anisotropy = map.anisotropy; gen.needsUpdate = true;
        made.push(gen);
      } catch (error) { gen = null; console.warn('Earth model: generated surface unavailable, the model map alone', error?.message || error); }
    }
    /* TONE: the valley's colours (natural look) */
    const num = (k, d, hi) => { const v = parseFloat(q.get(k)); return Number.isFinite(v) ? Math.min(hi, Math.max(0, v)) : d; };
    const toneMix = num('earthTone', TONE.mix, 1), reliefAmt = num('earthRelief', RELIEF.strength, 3);
    let tone = null;
    if (look === 'natural' && toneMix > 0) {
      try {
        tone = new THREE.Texture(await loadPicture(file(TONE.file), abort?.signal));
        tone.flipY = false; tone.colorSpace = THREE.NoColorSpace; tone.generateMipmaps = false;
        tone.minFilter = tone.magFilter = THREE.LinearFilter; tone.wrapS = tone.wrapT = THREE.ClampToEdgeWrapping; tone.needsUpdate = true;
        made.push(tone);
      } catch (error) { tone = null; console.warn('Earth model: tone lookup unavailable, the maps as they are', error?.message || error); }
    }
    /* RELIEF: the generated region's height (same size as its colour picture) */
    let height = null, heightFile = '';
    if (gen && reliefAmt > 0) {
      try {
        heightFile = `${RELIEF.file}-${gen.image.width >= 2048 ? 2048 : 1024}.webp`;
        height = new THREE.Texture(await loadPicture(file(heightFile), abort?.signal));
        height.flipY = false; height.colorSpace = THREE.NoColorSpace;
        height.wrapS = height.wrapT = THREE.ClampToEdgeWrapping;
        height.generateMipmaps = true; height.minFilter = THREE.LinearMipmapLinearFilter; height.magFilter = THREE.LinearFilter;
        height.anisotropy = map.anisotropy; height.needsUpdate = true;
        made.push(height);
      } catch (error) { height = null; console.warn('Earth model: relief unavailable, flat light', error?.message || error); }
    }
    /* ?earthRoi=1: the world's own Asia picture when it has it (uRoiReady), else fetched here, decoded flipped like the world does */
    let roi = null;
    if (wantRoi) {
      if (uniforms.uRoiReady?.value > 0 && uniforms.uRoi?.value?.image?.width > 1) roi = uniforms.uRoi.value;
      else {
        try {
          const small = Math.min(screen.width, screen.height) < 700;
          const blob = await (await fetchOk(new URL('../../../images/world/' + (small ? 'earth-asia-m.jpg' : 'earth-asia.jpg'), import.meta.url).href, abort?.signal)).blob();
          roi = new THREE.Texture(await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
          roi.flipY = false; roi.format = THREE.RedFormat; roi.internalFormat = 'R8'; roi.colorSpace = THREE.NoColorSpace;
          roi.generateMipmaps = true; roi.minFilter = THREE.LinearMipmapLinearFilter; roi.anisotropy = map.anisotropy; roi.needsUpdate = true;
          made.push(roi); roi.userData.ours = true;
        } catch (error) { roi = null; console.warn('Earth model: Asia picture unavailable, the model map alone', error?.message || error); }
      }
    }
    let mesh = parseGeometry(await geoP);
    if (quality === 'high') mesh = subdivide(mesh);
    const geometry = makeGeometry(THREE, mesh);
    made.push(geometry);
    const cloudsLive = { value: 0 };
    const material = new THREE.ShaderMaterial({
      name: 'rise-end-earth-' + look,
      vertexShader: VERTEX, fragmentShader: FRAGMENT,
      defines: look === 'natural' ? { EARTH_NATURAL: 1, ...(gen ? { EARTH_GEN: 1 } : {}), ...(tone ? { EARTH_TONE: 1 } : {}), ...(height ? { EARTH_RELIEF: 1 } : {}) } : roi ? { EARTH_ROI: 1 } : {},
      uniforms: {
        /* shared by reference with the old globe: the world keeps writing these */
        uClouds: uniforms.uClouds, uSun: uniforms.uSun, uTime: uniforms.uTime, uSunEnergy: uniforms.uSunEnergy, uDim: uniforms.uDim,
        uCloudAmount: uniforms.uCloudAmount, uScrim: uniforms.uScrim, uRes: uniforms.uRes, uGrade: uniforms.uGrade,
        uOcean: uniforms.uOcean, uOceanHi: uniforms.uOceanHi, uLand: uniforms.uLand, uLandHi: uniforms.uLandHi, uIce: uniforms.uIce,
        uCloud: uniforms.uCloud, uRim: uniforms.uRim,
        /* ours */
        uEarthMap: { value: map }, uCloudsLive: cloudsLive, uGlint: { value: glint },
        ...(roi ? { uRoi: { value: roi }, uRoiRect: uniforms.uRoiRect } : {}),
        ...(gen ? { uGen: { value: gen }, uGenFeather: { value: GEN.feather },
          uGenRect: { value: new THREE.Vector4((GEN.lon[0] + 180) / 360, GEN.lat[0] / 180 + .5, (GEN.lon[1] + 180) / 360, GEN.lat[1] / 180 + .5) } } : {}),
        ...(tone ? { uTone: { value: tone }, uToneMix: { value: toneMix } } : {}),
        ...(height ? { uGenH: { value: height }, uRelief: { value: reliefAmt },
          uReliefK: { value: RELIEF.k * height.image.width / 2048 }, uGenTexel: { value: new THREE.Vector2(1 / height.image.width, 1 / height.image.height) } } : {})
      }
    });
    for (const [k, v] of Object.entries(material.uniforms)) if (!v) throw new Error('uniform ' + k + ' missing from the old globe');
    made.push(material);
    const object = new THREE.Mesh(geometry, material);
    object.name = 'rise-end-earth';
    object.renderOrder = 1;
    /* The clouds: drawn once uClouds holds a real picture (the world's 1×1 stand-in until then; on the rise page the world may skip the old
       planet pictures, so uReady is not relied on). Checked per draw, a property read. */
    object.onBeforeRender = () => { const img = uniforms.uClouds.value?.image; cloudsLive.value = img && (img.width || 0) > 1 ? 1 : 0; };
    const info = { look, quality, oldMap: !!roi, map: mapFile + (roi ? ' + Asia picture (?earthRoi=1)' : '') + (gen ? ' + ' + genFile : '') + (height ? ' + ' + heightFile : ''),
      tone: tone ? toneMix : 0, relief: height ? reliefAmt : 0, triangles: mesh.index.length / 3, vertices: mesh.uv.length / 2, glint, ms: 0 };
    Object.defineProperty(info, 'uniforms', { value: material.uniforms });   /* live dials (QA): info.uniforms.uRelief.value … not serialised */
    info.ms = Math.round(performance.now() - t0);
    let disposed = false;
    return {
      object, ownHalo: false, info,
      /* upload the map and build the program now (a hidden scene holding a stand-in that shares the geometry and material) */
      compile(r = renderer, camera) {
        if (disposed) return Promise.resolve();
        r.initTexture?.(map); if (roi?.userData.ours) r.initTexture?.(roi); if (gen) r.initTexture?.(gen); if (tone) r.initTexture?.(tone); if (height) r.initTexture?.(height);
        let target = object; while (target.parent) target = target.parent;
        const scene = new THREE.Scene(), stand = new THREE.Mesh(geometry, material);
        scene.add(stand);
        const cam = camera || new THREE.PerspectiveCamera(30, 1, .05, 20);
        const done = () => { scene.remove(stand); };
        try {
          const p = r.compileAsync ? r.compileAsync(scene, cam, target.isScene ? target : null) : Promise.resolve(r.compile(scene, cam, target.isScene ? target : null));
          return p.then(done, done);
        } catch { done(); return Promise.resolve(); }
      },
      dispose() {
        if (disposed) return; disposed = true;
        object.removeFromParent?.();
        geometry.dispose(); material.dispose();
        map.image?.close?.(); map.dispose();
        for (const t of [gen, tone, height]) if (t) { t.image?.close?.(); t.dispose(); }
        if (roi?.userData.ours) { roi.image?.close?.(); roi.dispose(); }
      }
    };
  })();
  const timeout = new Promise(resolve => { timer = setTimeout(() => resolve('timeout'), 25000); });
  try {
    const earth = await Promise.race([work, timeout]);
    if (earth === 'timeout') throw new Error('timed out after 25 s');
    return earth;
  } catch (error) {
    console.warn('Earth model unavailable, the old globe stays:', error?.message || error);
    abort?.abort();
    work.then(e => e?.dispose?.(), () => {});
    for (const m of made) { try { m.image?.close?.(); m.dispose?.(); } catch { /* gone */ } }
    return null;
  } finally { clearTimeout(timer); }
}
