/* 山谷地圖・河裡的光（2026-12-24）
   光不是疊在河上的一條線，是河水自己帶著的：
   一 光絲：每條河幾十條很細的光絲，照水面的寬度排開、互相交纏，順著水流往湖裡走；中間快、岸邊慢。
      水面下另外有幾道寬而柔的光跟著走，水才有深度。
   二 匯流：四條河的光絲進了湖，順著同一個方向慢慢轉成一圈，越轉越裡面，淡掉。
   三 照亮兩岸：預先算好的一張「河光圖」，岩壁、樹和水面用同一個節奏亮起來（地面的著色器呼叫 riverLight）。
   四 換地方：一道比較亮的光沿著河跑：舊的地方 → 湖 → 新的地方；選到的那條河亮一點，其他三條退一步。
   全部一次繪製，位置放在一張小貼圖裡，每一格只改幾個數字。 */
import { LINES } from './river-lines.js';
import { createHeart } from './heart.js';

const LAKE = [.1218, -.0564], LEVEL = .105, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const angle = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

export const TUNE = {
  per: 40, wide: 7, river: 208, lake: 190,                        /* 每條河幾條絲、水面下幾道柔光；河的一段、湖裡的一段各取幾點 */
  fill: .92, braid: .80,                                 /* 占水面多寬；左右交纏多少 */
  step: .036, fade: 1.0, waist: .050, swell: .85, through: .85, spread: .16, mixed: .32, soft: .55, silk: .30,     /* 匯流：方向、最裡和最外的半徑、每轉一弧度往裡多少、每點距離 */
  width: .0034, broad: .046, base: .050, comet: 1.15, small: .30, under: .30, power: 1, sway: .006, speed: .30,
  rest: .70, chosen: 1.10, other: .42, hover: 1.05,
  land: 1, water: 1
};

/* 固定的亂數：每次打開都一樣 */
const random = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* 湖裡的路：湖口 → 湖心 → 對面的湖口，一條平順的曲線；大部分走對面，一部分彎去旁邊那條河 */
const OPPOSITE = [2, 3, 0, 1], BESIDE = [1, 0, 3, 2];
const MOUTH = LINES.map(f => { const m = f.length / 4, a = [f[m * 4 - 4] / 1000, f[m * 4 - 3] / 1000], b = [f[m * 4 - 28] / 1000, f[m * 4 - 27] / 1000], l = Math.hypot(a[0] - b[0], a[1] - b[1]); return { p: a, h: [(a[0] - b[0]) / l, (a[1] - b[1]) / l] }; });
const axis = k => { const u = q => { const x = LAKE[0] - MOUTH[q].p[0], z = LAKE[1] - MOUTH[q].p[1], l = Math.hypot(x, z); return [x / l, z / l]; }, a = u(k), b = u(OPPOSITE[k]), x = a[0] - b[0], z = a[1] - b[1], l = Math.hypot(x, z); return [x / l, z / l]; };
const WAYS = {};
function lakeWay(T, k, j, wide, rnd) {
  const to = rnd() < T.mixed ? BESIDE[k] : OPPOSITE[k], key = k + '-' + to; if (WAYS[key]) return WAYS[key];
  const A = MOUTH[k], B = MOUTH[to], D = axis(k), E = axis(to), out = [-E[0], -E[1]], pts = [], put = (p, u, q, v, n, skip) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) * 1.05; for (let i = skip; i <= n; i++) { const t = i / n, a = 2 * t ** 3 - 3 * t * t + 1, b = t ** 3 - 2 * t * t + t, c = 1 - a, d = t ** 3 - t * t; pts.push([0, 1].map(e => a * p[e] + b * u[e] * L + c * q[e] + d * v[e] * L)); } };
  let mid;
  if (to === OPPOSITE[k]) { put(A.p, A.h, LAKE, D, 120, 0); mid = pts.length - 1; put(LAKE, D, B.p, [-B.h[0], -B.h[1]], 120, 1); }
  else { const a = [LAKE[0] - D[0] * .34, LAKE[1] - D[1] * .34], b = [LAKE[0] + out[0] * .34, LAKE[1] + out[1] * .34]; put(A.p, A.h, a, D, 90, 0); put(a, D, b, out, 60, 1); mid = 120; put(b, out, B.p, [-B.h[0], -B.h[1]], 90, 1); }
  const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const at = d => { let i = 1; while (i < S.length - 1 && S[i] < d) i++; const t = clamp((d - S[i - 1]) / (S[i] - S[i - 1] || 1), 0, 1), a = pts[i - 1], b = pts[i], x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [a[0] + x * t, a[1] + z * t, -z / l, x / l]; };
  return WAYS[key] = { at, mid: S[mid], total: S[S.length - 1] };
}

/* 每條絲一列：x、z、法線的角度、走過的長度 */
export function buildThreads(T = TUNE) {
  const each = T.per + T.wide, rows = LINES.length * each, n = T.river + T.lake, data = new Float32Array(rows * n * 4), info = [], rnd = random(20261224); let row = 0;
  LINES.forEach((flat, k) => {
    const m = flat.length / 4, P = i => [flat[i * 4] / 1000, flat[i * 4 + 1] / 1000, flat[i * 4 + 2] / 1000, flat[i * 4 + 3] / 1000], total = (m - 1) * .06;
    const at = D => { const f = clamp((total - D) / .06, 0, m - 1.0001), i = Math.floor(f), t = f - i, a = P(i), b = P(i + 1); return a.map((v, q) => v + (b[q] - v) * t); };
    for (let j = 0; j < each; j++, row++) {
      const wide = j >= T.per, lane0 = wide ? ((j - T.per + .5) / T.wide * 2 - 1) * .72 : (j + .5) / T.per * 2 - 1 + (rnd() - .5) * .05, f1 = .55 + rnd() * .5, f2 = 1.5 + rnd() * 1.1, p1 = rnd() * TAU, p2 = rnd() * TAU, seed = rnd(), rank = wide ? .30 + .25 * rnd() : Math.pow(rnd(), 2.7);
      let o = row * n * 4, s = 0, px = 0, pz = 0, lx = 0, lz = 0, last = 0, len = 0;
      for (let i = 0; i < T.river; i++) {
        const x = 1 - i / (T.river - 1), D = total * (.35 * x + .65 * x * x), c = at(D), a = at(Math.min(total, D + .10)), b = at(Math.max(0, D - .10));
        let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
        let lane = lane0 * (1 - .42 * T.braid) + T.braid * (.62 * Math.sin(D * f1 + p1) + .34 * Math.sin(D * f2 + p2)) * (.75 + .25 * Math.cos(D * .7 + k)); lane = lane / Math.max(1, Math.abs(lane) * .55 + .45);
        const w = (lane < 0 ? c[2] : c[3]) * T.fill * lane; px = c[0] - tz * w; pz = c[1] + tx * w;
        if (i) s += Math.hypot(px - lx, pz - lz); if (i) last = Math.atan2(pz - lz, px - lx); lx = px; lz = pz;
        data[o++] = px; data[o++] = pz; data[o++] = Math.atan2(tx, -tz); data[o++] = s;
      }
      /* 湖裡：四股光照著水流靠攏，在湖心收成一束，穿過去之後往對面散開、淡掉 */
      const way = lakeWay(T, k, j, wide, rnd), q0 = [px, pz], off = [q0[0] - way.at(0)[0], q0[1] - way.at(0)[1]], n0 = way.at(0), lane1 = off[0] * n0[2] + off[1] * n0[3], tail = off[0] * n0[3] * -1 + off[1] * n0[2], near = (rnd() * 2 - 1) * T.waist * (wide ? 1.4 : 1), swing = rnd() * TAU, amp = (wide ? .3 : .55 + rnd() * .5);
      len = Math.min(T.lake - 2, (way.mid + T.through * (.55 + .75 * rnd())) / T.step);
      for (let i = 0; i < T.lake; i++) {
        const d = (i + 1) * T.step, c = way.at(Math.min(d, way.total)), e = d / way.mid, a = 1 - e;                 /* a：1 在湖口，0 在湖心，負的是過了湖心 */
        const w = lane1 * a * (1 + T.swell * 6 * Math.max(0, a) * (1 - Math.max(0, a))) + near * (1 - Math.min(1, Math.abs(a))) + amp * .030 * Math.sin(d * 2.6 + swing) * Math.min(1, Math.abs(a) * 1.6);
        const x = c[0] + c[2] * w, z = c[1] + c[3] * w; s += Math.hypot(x - lx, z - lz); data[o++] = x; data[o++] = z; data[o++] = Math.atan2(c[3], c[2]); data[o++] = s; lx = x; lz = z;
      }
      /* 河和湖接起來的地方磨順，線才沒有折角 */
      const R0 = row * n * 4, i0 = T.river - 46, i1 = T.river + 30;
      for (let it = 0; it < 90; it++) { let ax = data[R0 + (i0 - 1) * 4], az = data[R0 + (i0 - 1) * 4 + 1]; for (let i = i0; i < i1; i++) { const q = R0 + i * 4, e = Math.min(1, Math.min(i - i0, i1 - 1 - i) / 12), x = data[q], z = data[q + 1]; data[q] = x + e * .5 * ((ax + data[q + 4]) / 2 - x); data[q + 1] = z + e * .5 * ((az + data[q + 5]) / 2 - z); ax = x; az = z; } }
      for (let i = i0; i < T.river + T.lake; i++) { const q = R0 + i * 4, dx = data[q] - data[q - 4], dz = data[q + 1] - data[q - 3]; data[q + 3] = data[q - 1] + Math.hypot(dx, dz); if (i < i1) data[q + 2] = Math.atan2(dx, -dz); }
      info.push({ river: k, lane: lane0, seed, rank, len, hue: rnd(), wide });
    }
  });
  return { data, rows, n, info };
}

/* ---------- 地面、水、樹共用的一段：河光在這裡有多亮 ---------- */
export const RIVER_GLSL = `uniform sampler2D tGlow;uniform vec4 uRiver,uRun[2];uniform float uBeat,uGlowOn;uniform vec3 uGlowLand,uGlowWater;
  float riverPulse(float r){float a=sin(r*2.15+uBeat),b=sin(r*3.70+uBeat*1.63+1.7);return 1.+.26*a+.17*b+.10*a*b;}
  float riverRun(float k,float r){float v=0.;for(int i=0;i<2;i++){vec4 q=uRun[i];if(q.w>0.){float on=q.x>3.5?exp(-r*r*1.3):(abs(q.x-k)<.5?exp(-(r-q.y)*(r-q.y)/(q.z*q.z)):0.);v+=q.w*on;}}return v;}
  float riverLight(vec2 xz){if(uGlowOn<=0.)return 0.;vec2 d=xz-vec2(.7885,-.6334);vec2 uv=vec2(.5+dot(d,vec2(.77784,.62847))/20.,.5-dot(d,vec2(.62847,-.77784))/14.);
    if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return 0.;vec3 g=texture2D(tGlow,uv).rgb;float I=g.r*g.r;if(I<.0008)return 0.;vec2 V=g.gb*2.-1.;vec4 w=max(vec4(V.x,V.y,-V.x,-V.y),0.);float lake=max(0.,1.-dot(w,vec4(1.)));
    float r=distance(xz,vec2(${LAKE}));float run=w.x*riverRun(0.,r)+w.y*riverRun(1.,r)+w.z*riverRun(2.,r)+w.w*riverRun(3.,r)+lake*riverRun(4.,r);
    return I*uGlowOn*((dot(w,uRiver)+lake*dot(uRiver,vec4(.25)))*riverPulse(r)+run);}`;

export const riverUniforms = { tGlow: { value: null }, uRiver: { value: new Float32Array(4).fill(TUNE.rest) }, uRun: { value: new Float32Array([-1, 0, 1, 0, -1, 0, 1, 0]) }, uBeat: { value: 0 }, uGlowOn: { value: 0 },
  uGlowLand: { value: new Float32Array([.34, .86, 1.10]) }, uGlowWater: { value: new Float32Array([.004, .040, .064]) } };

const VS = `attribute vec4 aA,aB;uniform sampler2D tPath;uniform vec4 uN;uniform vec2 uView;uniform float uTime,uScale,uSway,uWidth,uFade;
  ${RIVER_GLSL.slice(0, RIVER_GLSL.indexOf('float riverLight'))}
  varying float vS,vSide,vPx,vOn,vEdge,vLake;flat varying vec4 vK;
  vec4 Q(float i){return texelFetch(tPath,ivec2(int(clamp(i,0.,uN.x-1.)),int(aA.x+.5)),0);}
  vec3 put(vec4 q){float w=uSway*(sin(q.w*2.3+aA.y*43.-uTime*.50)+.6*sin(q.w*5.1-aA.y*91.-uTime*.74));return vec3(q.x+cos(q.z)*w,${LEVEL}+.0045,q.y+sin(q.z)*w);}
  void main(){float i=position.x;vec4 q=Q(i);vec3 p=put(q);mat4 M=projectionMatrix*viewMatrix;vec4 c=M*vec4(p,1.),a=M*vec4(put(Q(i-1.)),1.),b=M*vec4(put(Q(i+1.)),1.);
    if(min(c.w,min(a.w,b.w))<.3){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec2 d=(b.xy/b.w-a.xy/a.w)*uView;d/=max(length(d),1e-4);float px=aA.w*uWidth*uScale/c.w,hf=.5*max(px,1.1)+.9;
    vec3 lift=p+normalize(cameraPosition-p)*.02;vec4 z=M*vec4(lift,1.);c.z=z.z/z.w*c.w;c.xy+=vec2(-d.y,d.x)*position.y*hf/uView*2.*c.w;
    float r=distance(p.xz,vec2(${LAKE})),inLake=smoothstep(uN.z-6.,uN.z+14.,i),far=smoothstep(0.,34.,i),end=pow(clamp(1.-(i-uN.z)/aB.w,0.,1.),uFade);
    float own=dot(uRiver,vec4(equal(ivec4(int(aA.z+.5)),ivec4(0,1,2,3)))),all=dot(uRiver,vec4(.25));
    vOn=min(1.,px/1.1)*far*end*(mix(own,mix(own,all,.6),inLake)*riverPulse(r)+riverRun(aA.z,r)*(1.-inLake)+inLake*riverRun(4.,r)*.8);
    vLake=inLake;vS=q.w;vSide=position.y*hf;vPx=max(px,1.1);vEdge=position.y;vK=vec4(aA.y,aB.y,aB.x,aB.z);gl_Position=c;}`;
const FS = `uniform float uSilk,uTime,uBase,uComet,uSmall,uPower,uUnder;varying float vS,vSide,vPx,vOn,vEdge,vLake;flat varying vec4 vK;   /* vK：種子、流速、亮的等級、偏綠或偏藍 */
  /* 一段一段往下游走的光：前面亮、後面拖一條尾巴；有些段落空著，才不會整條都亮 */
  float comet(float x){return exp(-(1.-x)*6.)*smoothstep(1.,.962,x);}
  float some(float k,float n){return step(n,fract(sin(k*91.73+vK.x*37.1)*4375.55));}
  void main(){if(vOn<=.002)discard;float d=abs(vSide),wide=step(1.5,vK.w),hue=vK.w-2.*wide,e=max(0.,1.-vEdge*vEdge),a=mix(smoothstep(vPx*.5+.75,vPx*.5-.55,d),e*e*uUnder,wide);if(a<=0.)discard;
    float s=vS-uTime*vK.y,pa=s/1.9+vK.x*7.,pb=s/.66+vK.x*23.+uTime*.05,A=comet(fract(pa))*some(floor(pa),.30),B=comet(fract(pb))*some(floor(pb),.52),h=mix(uBase*(.35+1.5*vK.z),uSilk*(.55+.45*vK.x),vLake)+uComet*A*(.12+vK.z)+uSmall*B*(.12+.9*vK.z);
    vec3 deep=mix(vec3(.040,.300,.460),vec3(.050,.370,.400),hue),mid=mix(vec3(.300,.660,.900),vec3(.320,.780,.800),hue),hot=vec3(.88,.98,1.);
    vec3 c=deep*min(h,1.)+mid*h*h/(h+.22)+hot*pow(max(h-.26,0.),1.6)*1.1;gl_FragColor=vec4(c*a*vOn*uPower,1.);}`;

export function createRiverLight({ THREE, renderer, scene, base = '', glow = 'relief/glow.webp', tune = TUNE }) {
  const T = tune, U = riverUniforms;
  const group = new THREE.Group(); group.name = 'River light'; scene.add(group);
  const u = { tPath: { value: null }, uN: { value: new THREE.Vector4() }, uView: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uScale: { value: 1 }, uSway: { value: T.sway }, uWidth: { value: 1 }, uFade: { value: T.fade }, uBase: { value: T.base }, uComet: { value: T.comet }, uSmall: { value: T.small }, uPower: { value: T.power }, uUnder: { value: T.under }, uSilk: { value: T.silk }, ...U };
  const material = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true, side: THREE.DoubleSide, depthTest: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, toneMapped: false });
  let mesh = null;
  function build() {
    const { data, rows, n, info } = buildThreads(T); u.tPath.value?.dispose(); if (mesh) { group.remove(mesh); mesh.geometry.dispose(); }
    const t = new THREE.DataTexture(data, n, rows, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; u.tPath.value = t; u.uN.value.set(n, rows, T.river, 0);
    const g = new THREE.InstancedBufferGeometry(), pos = new Float32Array(n * 6), idx = new Uint16Array((n - 1) * 6); for (let i = 0; i < n; i++) { pos.set([i, -1, 0, i, 1, 0], i * 6); if (i < n - 1) idx.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); const A = new Float32Array(rows * 4), B = new Float32Array(rows * 4);
    info.forEach((q, i) => { A.set([i, q.seed, q.river, q.wide ? T.broad * (.7 + .6 * q.seed) : T.width * (.55 + 1.1 * q.rank)], i * 4); B.set([q.rank, T.speed * (1.25 - .55 * q.lane * q.lane) * (.85 + .3 * q.seed), q.hue * .5 + (q.river === 0 || q.river === 2 ? .5 : 0) + (q.wide ? 2 : 0), q.len], i * 4); });
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = rows;
    mesh = new THREE.Mesh(g, material); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.name = 'River threads'; group.add(mesh); return { rows, n };
  }
  const size = build(), heart = createHeart({ THREE, group, uniforms: u, level: LEVEL, at: LAKE });
  const ready = fetch(new URL(base + glow, document.baseURI)).then(r => r.ok ? r.blob() : null).then(b => b && createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).then(b => { if (!b) return; const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.tGlow.value = t; U.uGlowOn.value = 1; }).catch(() => {});

  const S = { time: 0, on: -1, hover: -1, run: null, w: [T.rest, T.rest, T.rest, T.rest], view: new THREE.Vector2() }, FAR = [];
  const R = i => FAR[i] || 2.4;                                                     /* 地點離湖心多遠 */
  function update(dt, { camera, size: at, reduced = false } = {}) {
    if (!reduced) S.time += dt; u.uTime.value = S.time; U.uBeat.value = (S.time * .62) % (TAU * 100);
    if (at) { u.uView.value.set(at.x, at.y); u.uScale.value = camera.projectionMatrix.elements[5] * at.y * .5; }
    const k = 1 - Math.exp(-dt * 3.2), W = U.uRiver.value; for (let i = 0; i < 4; i++) { const goal = S.on < 0 ? (S.hover === i ? T.hover : T.rest) : S.on === i ? T.chosen : S.hover === i ? .9 : T.other; W[i] = mix(W[i], goal, k); }
    const A = U.uRun.value, q = S.run, set = (o, a, b, c, d) => { A[o] = a; A[o + 1] = b; A[o + 2] = c; A[o + 3] = d; }; A[3] = A[7] = 0;
    if (q) { q.t += dt; const t = q.t / q.seconds, p = Math.sin(clamp(t, 0, 1) * Math.PI) ** .5 * q.power; if (t >= 1) S.run = null;
      const inn = q.from < 0 ? 0 : .42, a = ease(t / Math.max(.001, inn + .1)), b = ease((t - inn - .06) / (.94 - inn));
      if (q.from >= 0 && t < inn + .12) set(0, q.from, mix(R(q.from), .5, a), .55, p); else set(0, 4, 0, 1, p * .8 * clamp(1 - Math.abs(t - inn - .08) / .22, 0, 1));
      if (q.to >= 0 && t > inn) set(4, q.to, mix(.6, R(q.to), b), .50, p); }
  }
  return { group, heart, uniforms: U, tune: T, material, size, ready, update, build, places(list) { list.forEach((a, i) => { FAR[i] = Math.hypot(a.x - LAKE[0], a.z - LAKE[1]); }); },
    select(i) { S.on = i ?? -1; }, hover(i) { S.hover = i ?? -1; }, run(from, to, seconds = 2) { if (seconds > .1 && from !== to) S.run = { from: from ?? -1, to: to ?? -1, seconds, t: 0, power: 1.6 }; },
    get still() { return !S.run; }, dispose() { group.removeFromParent(); mesh?.geometry.dispose(); material.dispose(); u.tPath.value?.dispose(); U.tGlow.value?.dispose(); } };
}
